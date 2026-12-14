/**
 * Access-control evaluator, uniform avatar resizer, and Markdown exporter for /docs.
 */

export function evaluateDocsAccess(accessConfig, referenceDate = new Date()) {
  if (!accessConfig) {
    return {
      isPublic: true,
      code: 200,
      mode: 'on',
      reason: 'Public documentation mode active.'
    };
  }

  const mode = accessConfig.visibilityMode || 'on';

  if (mode === 'off') {
    return {
      isPublic: false,
      code: 403,
      mode: 'off',
      reason: 'Documentation visibility has been paused (OFF) by an administrator.'
    };
  }

  if (mode === 'on') {
    return {
      isPublic: true,
      code: 200,
      mode: 'on',
      reason: 'Public visibility is ON — accessible to judges, investors, and evaluators.'
    };
  }

  // Scheduled window check
  const startMs = Date.parse(accessConfig.startAt || '');
  const endMs = Date.parse(accessConfig.endAt || '');
  const nowMs = referenceDate.getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return {
      isPublic: true,
      code: 200,
      mode: 'scheduled',
      reason: 'Schedule window incomplete — defaulting to public availability.'
    };
  }

  if (nowMs < startMs) {
    return {
      isPublic: false,
      code: 403,
      mode: 'scheduled',
      reason: `Scheduled showcase window opens on ${formatWindowDate(startMs)}.`
    };
  }

  if (nowMs > endMs) {
    return {
      isPublic: false,
      code: 403,
      mode: 'scheduled',
      reason: `Scheduled showcase window ended on ${formatWindowDate(endMs)}.`
    };
  }

  const remainingHours = Math.max(1, Math.round((endMs - nowMs) / (1000 * 60 * 60)));
  return {
    isPublic: true,
    code: 200,
    mode: 'scheduled',
    reason: `Active inside scheduled window (${remainingHours}h remaining).`
  };
}

export function formatWindowDate(msOrStr) {
  const date = typeof msOrStr === 'number' ? new Date(msOrStr) : new Date(msOrStr);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function resizeAvatarFile(file, size = 240) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Unable to decode image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

export function generateDocsMarkdown(docState, liveSnapshot) {
  const lines = [
    `# ${docState.meta.title} — Live Pitch Deck & Technical Documentation`,
    ``,
    `> ${docState.meta.subtitle}`,
    `> **Team:** ${docState.team.teamName} | **Track:** ${docState.team.track}`,
    `> **Generated:** ${new Date().toISOString()}`,
    ``,
    `## Live Telemetry Snapshot`,
    `- **Live Connection:** ${liveSnapshot.connectionLabel}`,
    `- **Tracked SOS Reports:** ${liveSnapshot.totalReports} (${liveSnapshot.pendingReports} pending, ${liveSnapshot.dispatchedReports} boats sent, ${liveSnapshot.resolvedReports} safe)`,
    `- **People Waiting Rescue:** ${liveSnapshot.peopleAtRisk}`,
    `- **Fleet Assets:** ${liveSnapshot.boatsCount} boats | **Free Shelter Beds:** ${liveSnapshot.availableBeds}/${liveSnapshot.totalShelterBeds}`,
    `- **Monitored Flood Zones:** ${liveSnapshot.zonesCount}`,
    ``,
    `---`,
    ``,
    `## A. Y Combinator–Style Pitch Deck`,
    ``
  ];

  (docState.pitchDeck || []).forEach((slide, idx) => {
    lines.push(`### ${idx + 1}. ${slide.title}`);
    lines.push(slide.headline ? `**${slide.headline}**\n` : '');
    lines.push(slide.body || '');
    if (slide.bullets?.length) {
      slide.bullets.forEach((b) => lines.push(`- ${b}`));
    }
    lines.push('');
  });

  lines.push(`## Team Roster — ${docState.team.teamName}`, '');
  (docState.team.members || []).forEach((m) => {
    lines.push(`- **${m.name}** — *${m.role}* (${m.email})`);
  });
  lines.push('', '---', '');

  (docState.sections || []).forEach((sec) => {
    lines.push(`## ${sec.badge}. ${sec.title}`);
    if (sec.summary) lines.push(`${sec.summary}\n`);
    if (sec.bullets?.length) {
      sec.bullets.forEach((b) => lines.push(`- ${b}`));
      lines.push('');
    }
  });

  return lines.join('\n');
}
