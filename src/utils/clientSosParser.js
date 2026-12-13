// Client-Side Multilingual SOS Parser & Baseline Seed Telemetry
// Mirrors backend NLP heuristics so the platform operates 100% edge-offline
// (e.g., during network loss or standalone Netlify cloud demo without FastAPI)

export const FLOOD_COORDINATES = {
  parshuram: { district: 'Feni', lat: 23.2125, lng: 91.4361 },
  fulgazi: { district: 'Feni', lat: 23.1672, lng: 91.4285 },
  chhagalnaiya: { district: 'Feni', lat: 23.0361, lng: 91.5186 },
  daganbhuiyan: { district: 'Feni', lat: 22.9352, lng: 91.3056 },
  feni: { district: 'Feni', lat: 23.0159, lng: 91.3976 },
  laksham: { district: 'Comilla', lat: 23.2417, lng: 91.125 },
  burichang: { district: 'Comilla', lat: 23.55, lng: 91.13 },
  comilla: { district: 'Comilla', lat: 23.4607, lng: 91.1809 },
  companiganj_sylhet: { district: 'Sylhet', lat: 25.0789, lng: 91.7511 },
  companiganj: { district: 'Noakhali', lat: 22.8681, lng: 91.2828 },
  senbagh: { district: 'Noakhali', lat: 22.9861, lng: 91.2333 },
  noakhali: { district: 'Noakhali', lat: 22.8696, lng: 91.0993 },
  gowainghat: { district: 'Sylhet', lat: 25.0833, lng: 91.9667 },
  sylhet: { district: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  chhatak: { district: 'Sunamganj', lat: 25.0417, lng: 91.6667 },
  sunamganj: { district: 'Sunamganj', lat: 25.0667, lng: 91.4 },
};

const ALIAS_MAP = {
  parshuram: ['parshuram', 'porshuram', 'পরশুরাম'],
  fulgazi: ['fulgazi', 'fulgaji', 'fulgachi', 'ফুলগাজী', 'ফুলগাজি', 'ফুলগাছি'],
  chhagalnaiya: ['chhagalnaiya', 'chagalnaiya', 'chagolnaiya', 'ছাগলনাইয়া'],
  daganbhuiyan: ['daganbhuiyan', 'daganbhuiya', 'দাগনভূঞা'],
  feni: ['feni', 'ফেনী', 'ফেনির', 'ফেনীর'],
  laksham: ['laksham', 'laksam', 'লাকসাম', 'লাকশাম'],
  burichang: ['burichang', 'বুড়িচং'],
  comilla: ['comilla', 'কুমিল্লা'],
  companiganj: ['companiganj', 'কোম্পানীগঞ্জ', 'কোম্পানিগঞ্জ'],
  senbagh: ['senbagh', 'সেনবাগ'],
  noakhali: ['noakhali', 'নোয়াখালী'],
  gowainghat: ['gowainghat', 'গোয়াইনঘাট'],
  sylhet: ['sylhet', 'সিলেট'],
  chhatak: ['chhatak', 'ছাতক'],
  sunamganj: ['sunamganj', 'সুনামগঞ্জ'],
};

const BANGLA_DIGITS = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export function parseSosClientSide(message) {
  let cleanMsg = String(message || '');
  for (const [bn, en] of Object.entries(BANGLA_DIGITS)) {
    cleanMsg = cleanMsg.split(bn).join(en);
  }
  const lowerMsg = cleanMsg.toLowerCase();
  const hasSylhetHint = lowerMsg.includes('sylhet') || lowerMsg.includes('সিলেট');

  let location = 'Feni District';
  let district = 'Feni';
  let lat = 23.0159;
  let lng = 91.3976;

  for (const [key, data] of Object.entries(FLOOD_COORDINATES)) {
    if (key === 'companiganj' && hasSylhetHint) continue;
    if (key === 'companiganj_sylhet') {
      if (hasSylhetHint && ALIAS_MAP.companiganj.some((a) => lowerMsg.includes(a))) {
        location = 'Companiganj, Sylhet';
        district = 'Sylhet';
        lat = data.lat;
        lng = data.lng;
        break;
      }
      continue;
    }
    const aliases = ALIAS_MAP[key] || [key];
    if (aliases.some((a) => lowerMsg.includes(a))) {
      location = `${key.charAt(0).toUpperCase() + key.slice(1)}, ${data.district}`;
      district = data.district;
      lat = data.lat;
      lng = data.lng;
      break;
    }
  }

  let peopleCount = 1;
  const pplMatch = lowerMsg.match(/(\d+)\s*(?:জন|jon|manush|people|person|persons|family|poribar|পরিবার)/);
  if (pplMatch) {
    peopleCount = Math.max(1, Math.min(250, parseInt(pplMatch[1], 10)));
  } else {
    const numMatch = lowerMsg.match(/\b(\d{1,3})\b/);
    if (numMatch) {
      const candidate = parseInt(numMatch[1], 10);
      if (candidate >= 1 && candidate <= 100) peopleCount = candidate;
    }
  }

  const criticalNeeds = [];
  const needPatterns = [
    ['bridge_collapse', ['bridge', 'ব্রিজ', 'ভেঙে', 'ভেঙ্গে', 'ভাঙা', 'venge', 'bhenge', 'collapse', 'সাঁকো', 'কালভার্ট']],
    ['rescue_boat', ['boat', 'বোট', 'নৌকা', 'nouka', 'trawler', 'rescue', 'উদ্ধার', 'atka', 'আটকা']],
    ['drinking_water', ['water', 'পানি', 'pani', 'পানীয় জল']],
    ['food', ['food', 'খাবার', 'khabar', 'shukna khabar', 'শুকনা খাবার']],
    ['medical', ['medical', 'ডাক্তার', 'ঔষধ', 'doctor', 'medicine', 'infant', 'shishu', 'শিশু', 'pregnant', 'গর্ভবতী']],
    ['shelter', ['shelter', 'আশ্রয়', 'ছাদ', 'roof', 'tola', 'তলা']],
  ];

  for (const [needKey, kws] of needPatterns) {
    if (kws.some((k) => lowerMsg.includes(k))) criticalNeeds.push(needKey);
  }
  if (criticalNeeds.length === 0) criticalNeeds.push('rescue_boat', 'drinking_water');

  const isUrgentHigh = ['ডুবে', 'submerged', 'dube', 'roof', 'ছাদ', 'পানি উঠছে', 'পানি বাড়ছে', 'দ্রুত', 'infant', 'শিশু', 'pregnant', 'গর্ভবতী', 'পানিবন্দি', '3 তলা', '3 tola'].some((w) => lowerMsg.includes(w));
  const isLifeThreatening = ['ডুবে গেছে', 'dube geche', 'বুক পানি', 'বাঁচতে চাই', 'জরুরি', 'জরুরী', 'ভেঙে', 'ভেঙ্গে', 'collapse', 'bridge', 'ব্রিজ'].some((w) => lowerMsg.includes(w));

  let severityScore = 2;
  if (isLifeThreatening || (isUrgentHigh && peopleCount >= 10) || criticalNeeds.includes('bridge_collapse')) {
    severityScore = 5;
  } else if (isUrgentHigh || criticalNeeds.includes('medical')) {
    severityScore = 4;
  } else if (criticalNeeds.includes('rescue_boat') || peopleCount > 4) {
    severityScore = 3;
  }

  const priorityMap = { 1: 'LOW', 2: 'LOW', 3: 'MEDIUM', 4: 'HIGH', 5: 'CRITICAL' };
  return {
    location,
    district,
    people_count: peopleCount,
    critical_needs: criticalNeeds,
    severity_score: severityScore,
    priority_level: priorityMap[severityScore] || 'MEDIUM',
    lat,
    lng,
  };
}

export function parseReportDate(ts) {
  if (!ts) return null;
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(String(ts)) ? String(ts) : `${ts}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isTodayLocal(ts) {
  const d = parseReportDate(ts);
  if (!d) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatReportTime(ts) {
  const d = parseReportDate(ts);
  if (!d) return '';
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isTodayLocal(ts)) return `Today • ${timeStr}`;
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr} • ${timeStr}`;
}

function getTodayTimestamp(minutesAgo) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 1).getTime();
  return new Date(Math.max(todayStart, now.getTime() - minutesAgo * 60000)).toISOString();
}

export const FALLBACK_SEED_REPORTS = [
  {
    id: 101,
    raw_message: 'ফেনী পরশুরাম ৩ তলায় ১০ জন আটকা, বোট লাগবে দ্রুত। ২ জন বৃদ্ধ ও ১ জন গর্ভবতী মহিলা আছেন!',
    source: 'TELEGRAM',
    sender_info: '@parshuram_relief_vol',
    location: 'Parshuram, Feni',
    district: 'Feni',
    people_count: 10,
    critical_needs: ['rescue_boat', 'medical', 'shelter'],
    severity_score: 5,
    priority_level: 'CRITICAL',
    lat: 23.2125,
    lng: 91.4361,
    status: 'PENDING',
    created_at: getTodayTimestamp(7),
  },
  {
    id: 102,
    raw_message: 'Noakhali Companiganj Char Elahi te 20 jon pani bondi. Shukna khabar ar drinking water nai please help!',
    source: 'WEB',
    sender_info: 'Companiganj Rescue Volunteer',
    location: 'Companiganj, Noakhali',
    district: 'Noakhali',
    people_count: 20,
    critical_needs: ['food', 'drinking_water', 'rescue_boat'],
    severity_score: 4,
    priority_level: 'HIGH',
    lat: 22.8681,
    lng: 91.2828,
    status: 'PENDING',
    created_at: getTodayTimestamp(15),
  },
  {
    id: 103,
    raw_message: 'বুড়িচং গোমতী নদীর বাঁধে ফাটল ধরেছে! ১৫ জন পরিবার সহ পানিবন্দি, দ্রুত স্পিড বোট দরকার!',
    source: 'TELEGRAM',
    sender_info: '@burichang_crisis',
    location: 'Burichang, Comilla',
    district: 'Comilla',
    people_count: 15,
    critical_needs: ['rescue_boat'],
    severity_score: 5,
    priority_level: 'CRITICAL',
    lat: 23.55,
    lng: 91.13,
    status: 'DISPATCHED',
    created_at: getTodayTimestamp(25),
  },
  {
    id: 104,
    raw_message: 'Sylhet Gowainghat Jaflong road dube geche, 8 people trapped, infant fever emergency doctor needed.',
    source: 'WEB',
    sender_info: 'Gowainghat Community Health',
    location: 'Gowainghat, Sylhet',
    district: 'Sylhet',
    people_count: 8,
    critical_needs: ['medical', 'rescue_boat'],
    severity_score: 4,
    priority_level: 'HIGH',
    lat: 25.0833,
    lng: 91.9667,
    status: 'PENDING',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 105,
    raw_message: 'ছাগলনাইয়া শুভপুর ব্রীজের কাছে ঘরের চালে ৫ জন, পানি বাড়ছে প্রতি ঘণ্টায়, দ্রুত বোট পাঠান!',
    source: 'SMS',
    sender_info: '+8801812345678',
    location: 'Chhagalnaiya, Feni',
    district: 'Feni',
    people_count: 5,
    critical_needs: ['rescue_boat'],
    severity_score: 5,
    priority_level: 'CRITICAL',
    lat: 23.0361,
    lng: 91.5186,
    status: 'PENDING',
    created_at: new Date(Date.now() - 95000000).toISOString(),
  },
];

export const FALLBACK_FLOOD_ZONES = [
  {
    id: 1,
    zone_name: 'Feni Muhuri Basin (Parshuram & Fulgazi)',
    district: 'Feni',
    lat: 23.18,
    lng: 91.44,
    radius_km: 14.0,
    flood_risk_level: 'SEVERE',
    risk_score: 91.5,
    predicted_inundation_hours: 6,
  },
  {
    id: 2,
    zone_name: 'Comilla Burichang Gumti River Reach',
    district: 'Comilla',
    lat: 23.55,
    lng: 91.13,
    radius_km: 12.0,
    flood_risk_level: 'MODERATE',
    risk_score: 68.0,
    predicted_inundation_hours: 12,
  },
  {
    id: 3,
    zone_name: 'Sylhet Surma-Kushiyara & Gowainghat Delta',
    district: 'Sylhet',
    lat: 25.0833,
    lng: 91.9667,
    radius_km: 18.0,
    flood_risk_level: 'SEVERE',
    risk_score: 94.2,
    predicted_inundation_hours: 6,
  },
];

export function computeStatsFromReports(reports) {
  return {
    total_reports: reports.length,
    pending: reports.filter((r) => r.status === 'PENDING').length,
    dispatched: reports.filter((r) => r.status === 'DISPATCHED').length,
    resolved: reports.filter((r) => r.status === 'RESOLVED').length,
    critical_severity: reports.filter((r) => r.severity_score >= 5).length,
    high_severity: reports.filter((r) => r.severity_score === 4).length,
    total_people_at_risk: reports
      .filter((r) => r.status !== 'RESOLVED')
      .reduce((acc, r) => acc + (r.people_count || 1), 0),
  };
}
