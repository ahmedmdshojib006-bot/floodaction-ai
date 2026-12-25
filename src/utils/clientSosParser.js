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
  barishal: { district: 'Barishal', lat: 22.705, lng: 90.3701 },
  bhola: { district: 'Bhola', lat: 22.6876, lng: 90.644 },
  patuakhali: { district: 'Patuakhali', lat: 22.3683, lng: 90.3458 },
  ashulia: { district: 'Dhaka', lat: 23.897, lng: 90.329 },
  savar: { district: 'Dhaka', lat: 23.8486, lng: 90.25 },
  dhaka: { district: 'Dhaka', lat: 23.7104, lng: 90.4074 },
  gazipur: { district: 'Gazipur', lat: 23.9984, lng: 90.4223 },
  narayanganj: { district: 'Narayanganj', lat: 23.6135, lng: 90.503 },
  tangail: { district: 'Tangail', lat: 24.2498, lng: 89.9166 },
  chattogram: { district: 'Chattogram', lat: 22.3384, lng: 91.8317 },
  coxsbazar: { district: "Cox's Bazar", lat: 21.4397, lng: 92.0096 },
  brahmanbaria: { district: 'Brahmanbaria', lat: 23.9746, lng: 91.1123 },
  chandpur: { district: 'Chandpur', lat: 23.2271, lng: 90.6543 },
  lakshmipur: { district: 'Lakshmipur', lat: 22.9443, lng: 90.83 },
  rajshahi: { district: 'Rajshahi', lat: 24.374, lng: 88.6011 },
  bogura: { district: 'Bogura', lat: 24.851, lng: 89.3711 },
  sirajganj: { district: 'Sirajganj', lat: 24.4577, lng: 89.708 },
  khulna: { district: 'Khulna', lat: 22.8098, lng: 89.5644 },
  satkhira: { district: 'Satkhira', lat: 22.7082, lng: 89.0718 },
  jashore: { district: 'Jashore', lat: 23.0842, lng: 89.1247 },
  rangpur: { district: 'Rangpur', lat: 25.7466, lng: 89.2517 },
  kurigram: { district: 'Kurigram', lat: 25.806, lng: 89.6434 },
  dinajpur: { district: 'Dinajpur', lat: 25.6274, lng: 88.6378 },
  mymensingh: { district: 'Mymensingh', lat: 24.7564, lng: 90.4065 },
  jamalpur: { district: 'Jamalpur', lat: 24.9197, lng: 89.9481 },
  habiganj: { district: 'Habiganj', lat: 24.3804, lng: 91.413 },
  moulvibazar: { district: 'Moulvibazar', lat: 24.4851, lng: 91.8802 },
};

const ALIAS_MAP = {
  parshuram: ['parshuram', 'porshuram', 'পরশুরাম'],
  fulgazi: ['fulgazi', 'fulgaji', 'fulgachi', 'ফুলগাজী', 'ফুলগাজি', 'ফুলগাছি'],
  chhagalnaiya: ['chhagalnaiya', 'chagalnaiya', 'chagolnaiya', 'ছাগলনাইয়া'],
  daganbhuiyan: ['daganbhuiyan', 'daganbhuiya', 'দাগনভূঞা'],
  feni: ['feni', 'ফেনী', 'ফেনির', 'ফেনীর'],
  laksham: ['laksham', 'laksam', 'লাকসাম', 'লাকশাম'],
  burichang: ['burichang', 'বুড়িচং'],
  comilla: ['comilla', 'cumilla', 'kumilla', 'কুমিল্লা'],
  companiganj: ['companiganj', 'কোম্পানীগঞ্জ', 'কোম্পানিগঞ্জ'],
  senbagh: ['senbagh', 'সেনবাগ'],
  noakhali: ['noakhali', 'নোয়াখালী', 'নোয়াখালী'],
  gowainghat: ['gowainghat', 'গোয়াইনঘাট'],
  sylhet: ['sylhet', 'সিলেট'],
  chhatak: ['chhatak', 'ছাতক'],
  sunamganj: ['sunamganj', 'সুনামগঞ্জ'],
  barishal: ['barishal', 'borishal', 'barisal', 'borisal', 'বরিশাল'],
  bhola: ['bhola', 'ভোলা'],
  patuakhali: ['patuakhali', 'পটুয়াখালী', 'পটুয়াখালী'],
  ashulia: ['ashulia', 'আশুলিয়া', 'আশুলিয়া'],
  savar: ['savar', 'সাভার'],
  dhaka: ['dhaka', 'daka', 'ঢাকা'],
  gazipur: ['gazipur', 'গাজীপুর'],
  narayanganj: ['narayanganj', 'নারায়ণগঞ্জ'],
  tangail: ['tangail', 'টাঙ্গাইল'],
  chattogram: ['chattogram', 'chittagong', 'chitagong', 'চট্টগ্রাম'],
  coxsbazar: ["cox's bazar", 'coxs bazar', 'coxsbazar', 'কক্সবাজার'],
  brahmanbaria: ['brahmanbaria', 'b.baria', 'ব্রাহ্মণবাড়িয়া'],
  chandpur: ['chandpur', 'চাঁদপুর'],
  lakshmipur: ['lakshmipur', 'laxmipur', 'লক্ষ্মীপুর'],
  rajshahi: ['rajshahi', 'রাজশাহী'],
  bogura: ['bogura', 'bogra', 'বগুড়া', 'বগুড়া'],
  sirajganj: ['sirajganj', 'সিরাজগঞ্জ'],
  khulna: ['khulna', 'খুলনা'],
  satkhira: ['satkhira', 'সাতক্ষীরা'],
  jashore: ['jashore', 'jessore', 'যশোর'],
  rangpur: ['rangpur', 'রংপুর'],
  kurigram: ['kurigram', 'কুড়িগ্রাম'],
  dinajpur: ['dinajpur', 'দিনাজপুর'],
  mymensingh: ['mymensingh', 'ময়মনসিংহ'],
  jamalpur: ['jamalpur', 'জামালপুর'],
  habiganj: ['habiganj', 'হবিগঞ্জ'],
  moulvibazar: ['moulvibazar', 'maulvibazar', 'মৌলভীবাজার'],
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

  let location = 'Bangladesh (Sector Unspecified)';
  let district = 'Bangladesh';
  let lat = 23.685;
  let lng = 90.3563;

  // Check explicit Bangladesh decimal coordinates if pasted
  const coordMatch = cleanMsg.match(/(-?\d{1,2}\.\d{3,8})\s*[,\s]\s*(-?\d{1,3}\.\d{3,8})/);
  let matchedExplicitCoords = false;
  if (coordMatch) {
    const c1 = parseFloat(coordMatch[1]);
    const c2 = parseFloat(coordMatch[2]);
    if (c1 >= 20.5 && c1 <= 26.7 && c2 >= 88.0 && c2 <= 92.8) {
      lat = c1;
      lng = c2;
      location = `Bangladesh GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) [GPS]`;
      matchedExplicitCoords = true;
    } else if (c2 >= 20.5 && c2 <= 26.7 && c1 >= 88.0 && c1 <= 92.8) {
      lat = c2;
      lng = c1;
      location = `Bangladesh GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) [GPS]`;
      matchedExplicitCoords = true;
    }
  }

  if (!matchedExplicitCoords) {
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
        const pretty = data.district.toLowerCase() === key ? `${data.district}, Bangladesh` : `${key.charAt(0).toUpperCase() + key.slice(1)}, ${data.district}`;
        location = pretty;
        district = data.district;
        lat = data.lat;
        lng = data.lng;
        break;
      }
    }
  }

  // Strip decimal coordinate values before reading headcount
  const msgNoDecimals = lowerMsg.replace(/-?\d+\.\d+/g, ' ');
  let peopleCount = 1;
  const pplMatch = msgNoDecimals.match(/(\d+)\s*(?:জন|jon|manush|people|person|persons|family|poribar|পরিবার)/);
  if (pplMatch) {
    peopleCount = Math.max(1, Math.min(250, parseInt(pplMatch[1], 10)));
  } else {
    const numMatch = msgNoDecimals.match(/\b(\d{1,3})\b/);
    if (numMatch) {
      const candidate = parseInt(numMatch[1], 10);
      if (candidate >= 1 && candidate <= 100) peopleCount = candidate;
    }
  }

  const criticalNeeds = [];
  const needPatterns = [
    ['bridge_collapse', ['bridge', 'ব্রিজ', 'ভেঙে', 'ভেঙ্গে', 'ভাঙা', 'venge', 'bhenge', 'collapse', 'সাঁকো', 'কালভার্ট']],
    ['rescue_boat', ['boat', 'বোট', 'নৌকা', 'nouka', 'trawler', 'rescue', 'উদ্ধার', 'atka', 'attka', 'আটকা']],
    ['drinking_water', ['water', 'পানি', 'pani', 'পানীয় জল']],
    ['food', ['food', 'খাবার', 'khabar', 'shukna khabar', 'শুকনা খাবার']],
    ['medical', ['medical', 'ডাক্তার', 'ঔষধ', 'ওষুধ', 'doctor', 'medicine', 'infant', 'shishu', 'শিশু', 'pregnant', 'pregnent', 'gorvoboti', 'গর্ভবতী']],
    ['shelter', ['shelter', 'আশ্রয়', 'ছাদ', 'roof', 'tola', 'তলা']],
  ];

  for (const [needKey, kws] of needPatterns) {
    if (kws.some((k) => lowerMsg.includes(k))) criticalNeeds.push(needKey);
  }
  if (criticalNeeds.length === 0) criticalNeeds.push('rescue_boat', 'drinking_water');

  const isUrgentHigh = ['ডুবে', 'submerged', 'dube', 'roof', 'ছাদ', 'পানি উঠছে', 'পানি বাড়ছে', 'দ্রুত', 'infant', 'শিশু', 'pregnant', 'pregnent', 'gorvoboti', 'গর্ভবতী', 'পানিবন্দি', '3 তলা', '3 tola'].some((w) => lowerMsg.includes(w));
  const isLifeThreatening = ['ডুবে গেছে', 'dube geche', 'বুক পানি', 'বাঁচতে চাই', 'জরুরি', 'জরুরী', 'ভেঙে', 'ভেঙ্গে', 'collapse', 'bridge', 'ব্রিজ', 'pregnant', 'pregnent'].some((w) => lowerMsg.includes(w));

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

function getPastTimestamp(hoursAgo) {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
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
    created_at: getPastTimestamp(26),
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
    created_at: getPastTimestamp(28),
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
    created_at: getPastTimestamp(31),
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
    created_at: getPastTimestamp(42),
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
    created_at: getPastTimestamp(48),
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
