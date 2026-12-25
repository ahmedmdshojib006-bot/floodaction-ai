import os
import re
import json
import logging
from typing import Dict, Any, Optional, Tuple
import httpx

logger = logging.getLogger("FloodAction.AIParser")

NOMINATIM_HEADERS = {
    "User-Agent": "FloodActionAI-EmergencyDispatch/2.0 (ahmedmdshojib006@gmail.com)"
}

# Specific flood-prone upazilas first (matches specific sub-areas before district hub)
CORE_FLOOD_COORDINATES = {
    # Feni Upazilas
    "parshuram": {"district": "Feni", "lat": 23.2125, "lng": 91.4361},
    "fulgazi": {"district": "Feni", "lat": 23.1672, "lng": 91.4285},
    "chhagalnaiya": {"district": "Feni", "lat": 23.0361, "lng": 91.5186},
    "daganbhuiyan": {"district": "Feni", "lat": 22.9352, "lng": 91.3056},
    "sonagazi": {"district": "Feni", "lat": 22.8500, "lng": 91.3833},
    "muhuri": {"district": "Feni", "lat": 23.1800, "lng": 91.4400},
    "feni": {"district": "Feni", "lat": 23.0159, "lng": 91.3976},

    # Noakhali Upazilas
    "companiganj": {"district": "Noakhali", "lat": 22.8681, "lng": 91.2828},
    "senbagh": {"district": "Noakhali", "lat": 22.9861, "lng": 91.2333},
    "begumganj": {"district": "Noakhali", "lat": 22.9469, "lng": 91.1000},
    "kabirhat": {"district": "Noakhali", "lat": 22.8417, "lng": 91.1944},
    "subarnachar": {"district": "Noakhali", "lat": 22.6833, "lng": 91.1333},
    "maijdee": {"district": "Noakhali", "lat": 22.8712, "lng": 91.0973},
    "noakhali": {"district": "Noakhali", "lat": 22.8696, "lng": 91.0993},

    # Comilla Upazilas
    "burichang": {"district": "Comilla", "lat": 23.5500, "lng": 91.1300},
    "brahmanpara": {"district": "Comilla", "lat": 23.6167, "lng": 91.1167},
    "debidwar": {"district": "Comilla", "lat": 23.6000, "lng": 90.9833},
    "chauddagram": {"district": "Comilla", "lat": 23.2167, "lng": 91.3167},
    "muradnagar": {"district": "Comilla", "lat": 23.6333, "lng": 90.9667},
    "laksham": {"district": "Comilla", "lat": 23.2417, "lng": 91.1250},
    "manoharganj": {"district": "Comilla", "lat": 23.1833, "lng": 91.1167},
    "nangalkot": {"district": "Comilla", "lat": 23.1611, "lng": 91.2000},
    "gumti": {"district": "Comilla", "lat": 23.5200, "lng": 91.1500},
    "comilla": {"district": "Comilla", "lat": 23.4607, "lng": 91.1809},

    # Sylhet & Sunamganj Upazilas
    "gowainghat": {"district": "Sylhet", "lat": 25.0833, "lng": 91.9667},
    "kanaighat": {"district": "Sylhet", "lat": 25.0167, "lng": 92.2667},
    "bholaganj": {"district": "Sylhet", "lat": 25.1500, "lng": 91.7500},
    "companiganj_sylhet": {"district": "Sylhet", "lat": 25.0789, "lng": 91.7511},
    "zakiganj": {"district": "Sylhet", "lat": 24.8833, "lng": 92.3667},
    "sylhet": {"district": "Sylhet", "lat": 24.8949, "lng": 91.8687},
    "chhatak": {"district": "Sunamganj", "lat": 25.0417, "lng": 91.6667},
    "tahirpur": {"district": "Sunamganj", "lat": 25.1000, "lng": 91.1833},
    "sunamganj": {"district": "Sunamganj", "lat": 25.0667, "lng": 91.4000},
}


def _load_nationwide_coordinates() -> Dict[str, Dict[str, Any]]:
    combined = dict(CORE_FLOOD_COORDINATES)
    data_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "bd_districts.json")
    try:
        with open(data_file, "r", encoding="utf-8") as f:
            bd_data = json.load(f)
        # Put sub-city hubs (ashulia/savar/uttara/mirpur/dhanmondi) BEFORE 'dhaka'
        for hub in ["ashulia", "savar", "uttara", "mirpur", "dhanmondi"]:
            if hub in bd_data and hub not in combined:
                combined[hub] = bd_data[hub]
        for key, val in bd_data.items():
            if key not in combined:
                combined[key] = val
    except Exception as err:
        logger.warning(f"Could not load bd_districts.json ({err}); continuing with core hubs.")
    return combined


BANGLADESH_FLOOD_COORDINATES = _load_nationwide_coordinates()

KEY_ALIASES: Dict[str, list] = {
    "parshuram": ["parshuram", "porshuram", "পরশুরাম", "পরশুরামের"],
    "fulgazi": ["fulgazi", "fulgaji", "fulgachi", "ফুলগাজী", "ফুলগাজি", "ফুলগাজীর", "ফুলগাছি"],
    "chhagalnaiya": ["chhagalnaiya", "chagalnaiya", "chagolnaiya", "ছাগলনাইয়া", "ছাগলনাইয়ার"],
    "daganbhuiyan": ["daganbhuiyan", "daganbhuiya", "দাগনভূঞা", "দাগনভূঁইয়া"],
    "sonagazi": ["sonagazi", "sonagaji", "সোনাগাজী", "সোনাগাজি"],
    "feni": ["feni", "ফেনী", "ফেনির", "ফেনীর"],
    "muhuri": ["muhuri", "মুহুরী", "মুহুরি"],
    "companiganj_sylhet": ["companiganj sylhet", "companiganj, sylhet", "কোম্পানীগঞ্জ সিলেট"],
    "companiganj": ["companiganj", "কোম্পানীগঞ্জ", "কোম্পানিগঞ্জ"],
    "senbagh": ["senbagh", "সেনবাগ"],
    "begumganj": ["begumganj", "বেগমগঞ্জ"],
    "noakhali": ["noakhali", "নোয়াখালী", "নোয়াখালী"],
    "burichang": ["burichang", "বুড়িচং", "বুড়িচং"],
    "laksham": ["laksham", "laksam", "লাকসাম", "লাকসামের", "লাকশাম", "লাকশামের"],
    "manoharganj": ["manoharganj", "monoharganj", "মনোহরগঞ্জ", "মনোহরগঞ্জের"],
    "nangalkot": ["nangalkot", "নাঙ্গলকোট", "নাঙ্গলকোটের"],
    "comilla": ["comilla", "cumilla", "kumilla", "কুমিল্লা", "কুমিল্লার"],
    "gumti": ["gumti", "গোমতী", "গোমতি"],
    "gowainghat": ["gowainghat", "গোয়াইনঘাট", "গোয়াইনঘাট"],
    "sylhet": ["sylhet", "সিলেট", "সিলেটের"],
    "sunamganj": ["sunamganj", "সুনামগঞ্জ", "সুনামগঞ্জের"],
    "chhatak": ["chhatak", "ছাতক"],
    # Nationwide Districts + Phonetic Bangla/Banglish Aliases
    "barishal": ["barishal", "borishal", "barisal", "borisal", "বরিশাল", "বরিশালের"],
    "bhola": ["bhola", "ভোলা", "ভোলার"],
    "patuakhali": ["patuakhali", "পটুয়াখালী", "পটুয়াখালী"],
    "pirojpur": ["pirojpur", "পিরোজপুর"],
    "barguna": ["barguna", "বরগুনা"],
    "jhalokathi": ["jhalokathi", "jhalokati", "ঝালকাঠি", "ঝালকাঠী"],
    "ashulia": ["ashulia", "আশুলিয়া", "আশুলিয়া"],
    "savar": ["savar", "সাভার", "সাভারের"],
    "uttara": ["uttara", "উত্তরা", "উত্তরার"],
    "mirpur": ["mirpur", "মিরপুর", "মিরপুরের"],
    "dhanmondi": ["dhanmondi", "ধানমন্ডি", "ধানমন্ডির"],
    "dhaka": ["dhaka", "daka", "ঢাকা", "ঢাকার"],
    "gazipur": ["gazipur", "গাজীপুর", "গাজীপুরের"],
    "narayanganj": ["narayanganj", "নারায়ণগঞ্জ", "নারায়ণগঞ্জ"],
    "tangail": ["tangail", "টাঙ্গাইল", "টাঙ্গাইলের"],
    "manikganj": ["manikganj", "মানিকগঞ্জ"],
    "munshiganj": ["munshiganj", "মুন্সীগঞ্জ", "মুন্সিগঞ্জ"],
    "narsingdi": ["narsingdi", "নরসিংদী"],
    "faridpur": ["faridpur", "ফরিদপুর"],
    "gopalganj": ["gopalganj", "গোপালগঞ্জ"],
    "madaripur": ["madaripur", "মাদারীপুর"],
    "rajbari": ["rajbari", "রাজবাড়ী", "রাজবাড়ী"],
    "shariatpur": ["shariatpur", "শরীয়তপুর", "শরীয়তপুর"],
    "kishoreganj": ["kishoreganj", "কিশোরগঞ্জ"],
    "chattogram": ["chattogram", "chittagong", "chitagong", "chattagram", "চট্টগ্রাম", "চট্টগ্রামের"],
    "cox's bazar": ["cox's bazar", "coxs bazar", "coxsbazar", "cox bazar", "কক্সবাজার"],
    "bandarban": ["bandarban", "বান্দরবান"],
    "rangamati": ["rangamati", "রাঙ্গামাটি", "রাঙামাটি"],
    "khagrachhari": ["khagrachhari", "khagrachari", "খাগড়াছড়ি", "খাগড়াছড়ি"],
    "brahmanbaria": ["brahmanbaria", "b.baria", "bbaria", "ব্রাহ্মণবাড়িয়া", "ব্রাহ্মণবাড়িয়া"],
    "chandpur": ["chandpur", "চাঁদপুর"],
    "lakshmipur": ["lakshmipur", "laxmipur", "লক্ষ্মীপুর"],
    "rajshahi": ["rajshahi", "রাজশাহী"],
    "bogura": ["bogura", "bogra", "বগুড়া", "বগুড়া"],
    "pabna": ["pabna", "পাবনা"],
    "sirajganj": ["sirajganj", "সিরাজগঞ্জ"],
    "natore": ["natore", "নাটোর"],
    "naogaon": ["naogaon", "নওগাঁ"],
    "chapainawabganj": ["chapainawabganj", "chapai", "nawabganj", "চাঁপাইনবাবগঞ্জ"],
    "joypurhat": ["joypurhat", "জয়পুরহাট", "জয়পুরহাট"],
    "khulna": ["khulna", "খুলনা", "খুলনার"],
    "jashore": ["jashore", "jessore", "যশোর"],
    "satkhira": ["satkhira", "সাতক্ষীরা"],
    "bagerhat": ["bagerhat", "বাগেরহাট"],
    "kushtia": ["kushtia", "কুষ্টিয়া", "কুষ্টিয়া"],
    "chuadanga": ["chuadanga", "চুয়াডাঙ্গা", "চুয়াডাঙ্গা"],
    "jhenaidah": ["jhenaidah", "jhenidah", "ঝিনাইদহ"],
    "magura": ["magura", "মাগুরা"],
    "meherpur": ["meherpur", "মেহেরপুর"],
    "narail": ["narail", "নড়াইল", "নড়াইল"],
    "rangpur": ["rangpur", "রংপুর"],
    "dinajpur": ["dinajpur", "দিনাজপুর"],
    "kurigram": ["kurigram", "কুড়িগ্রাম", "কুড়িগ্রাম"],
    "gaibandha": ["gaibandha", "গাইবান্ধা"],
    "nilphamari": ["nilphamari", "নীলফামারী"],
    "lalmonirhat": ["lalmonirhat", "লালমনিরহাট"],
    "thakurgaon": ["thakurgaon", "ঠাকুরগাঁও"],
    "panchagarh": ["panchagarh", "পঞ্চগড়", "পঞ্চগড়"],
    "mymensingh": ["mymensingh", "ময়মনসিংহ", "ময়মনসিংহ"],
    "jamalpur": ["jamalpur", "জামালপুর"],
    "sherpur": ["sherpur", "শেরপুর"],
    "netrokona": ["netrokona", "নেত্রকোনা", "নেত্রকোণা"],
    "habiganj": ["habiganj", "হবিগঞ্জ"],
    "moulvibazar": ["moulvibazar", "maulvibazar", "মৌলভীবাজার"],
}

BANGLA_DIGITS_MAP = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
}

COORD_PAIR_REGEX = re.compile(r'(-?\d{1,2}\.\d{3,8})\s*[,\s]\s*(-?\d{1,3}\.\d{3,8})')

LANDMARK_SPLIT_REGEX = re.compile(
    r'([A-Za-z0-9\u0980-\u09FF\-\']+(?:\s+[A-Za-z0-9\u0980-\u09FF\-\']+){0,2}\s+'
    r'(?:bazar|bazare|বাজার|বাজারে|road|rd|রোড|রোডে|more|mor|মোড়|মোড়ে|school|স্কুল|স্কুলে|college|কলেজ|hospital|হাসপাতাল|char|চর|para|পাড়া|ward|ওয়ার্ড|union|ইউনিয়ন|bridge|ব্রিজ|gate|গেট|hat|হাট|masjid|মসজিদ|madrasa|মাদ্রাসা|station|স্টেশন))',
    re.IGNORECASE
)

COMMON_GENERIC_TOKENS = {
    "feni", "sadar", "sodor", "sodore", "sadore", "ফেনী", "সদর", "সদরে",
    "school", "chade", "chad", "ছাদ", "ছাদে", "tola", "tolai", "তলা", "তলায়"
}

SUBLOCALITY_HINTS = {
    "mohipal": "Mohipal",
    "mahipal": "Mohipal",
    "মহিপাল": "Mohipal",
    "lalpol": "Lalpol",
    "লালপোল": "Lalpol",
    "shorshodi": "Shorshodi",
    "শর্শদি": "Shorshodi",
    "fazilpur": "Fazilpur",
    "ফাজিলপুর": "Fazilpur",
    "kazirbag": "Kazirbag",
    "mizan road": "Mizan Road",
    "trunk road": "Trunk Road",
    "kandirpar": "Kandirpar",
    "boshurhat": "Bosurhat",
    "বসুরহাট": "Bosurhat",
    "jaflong": "Jaflong",
    "bishnakandi": "Bishnakandi",
    "tamabil": "Tamabil",
}

BANGLISH_STOPWORDS = {
    "a", "e", "te", "ay", "oi", "ei", "theke", "kore", "kora", "ache", "achen",
    "manush", "jon", "জন", "people", "person", "persons", "family", "poribar", "পরিবার",
    "atka", "attka", "atke", "আটকা", "আটকে", "pani", "পানি", "water", "boat", "বোট", "নৌকা", "nouka",
    "lagbe", "drkr", "dorkar", "help", "sos", "please", "pls", "location", "loc", "spot",
    "urgent", "emergency", "bonna", "বন্যা", "flood", "pregnant", "pregnent", "gorvoboti",
    "garvoboti", "গর্ভবতী", "child", "baccha", "shishu", "briddho", "khabar", "food",
    "medicine", "oushodh", "osudh", "doctor", "shelter", "ashroy", "bridge", "sador", "sodor",
    "sadore", "sodore", "sadar", "সদর", "সদরে", "te", "er", "dike", "pase", "pashe", "kache",
    "ami", "amra", "amar", "tumi", "ekhane", "okhane", "jai", "jawa", "kothai", "bhai", "vai",
    "barche", "uthche", "uthtese", "dube", "geche", "nai", "chade", "chad", "tola", "tolai",
    "shukna", "drinking", "medical", "rescue", "please", "immediately", "hospital",
    "bondi", "বন্দি", "elaka", "elakai", "area", "gram", "grame", "village", "place",
    "bari", "barite", "thaka"
}


def convert_bangla_digits(text: str) -> str:
    for bn, en in BANGLA_DIGITS_MAP.items():
        text = text.replace(bn, en)
    return text


def _is_inside_bangladesh(lat: float, lng: float) -> bool:
    return 20.5 <= lat <= 26.7 and 88.0 <= lng <= 92.8


def extract_bd_coordinates_from_text(message: str) -> Optional[Tuple[float, float]]:
    """Extracts explicit decimal coordinate pairs if they lie inside Bangladesh."""
    for match in COORD_PAIR_REGEX.finditer(message or ""):
        try:
            v1 = float(match.group(1))
            v2 = float(match.group(2))
            if _is_inside_bangladesh(v1, v2):
                return (v1, v2)
            if _is_inside_bangladesh(v2, v1):
                return (v2, v1)
        except Exception:
            continue
    return None


def parse_with_heuristics(message: str) -> Dict[str, Any]:
    """Intelligent NLP heuristic parser across all 64 districts of Bangladesh."""
    clean_msg = convert_bangla_digits(message)
    lower_msg = clean_msg.lower()

    # Default neutral Bangladesh centroid instead of defaulting blindly to Feni
    matched_loc = "Bangladesh (Sector Unspecified)"
    matched_district = "Bangladesh"
    lat = 23.6850
    lng = 90.3563
    loc_matched = False

    has_sylhet_hint = any(s in lower_msg for s in ["sylhet", "সিলেট", "bholaganj", "ভোলাগঞ্জ"])

    for key, data in BANGLADESH_FLOOD_COORDINATES.items():
        if key == "companiganj" and has_sylhet_hint:
            continue
        aliases = KEY_ALIASES.get(key, [key])
        if key == "companiganj_sylhet" and has_sylhet_hint and any(
            a in lower_msg for a in KEY_ALIASES["companiganj"]
        ):
            matched_loc = f"Companiganj, {data['district']}"
            matched_district = data["district"]
            lat = data["lat"]
            lng = data["lng"]
            loc_matched = True
            break

        if any(alias in lower_msg for alias in aliases):
            clean_name = "Companiganj" if key == "companiganj_sylhet" else key.replace("_", " ").title()
            if clean_name.lower() == data["district"].lower():
                matched_loc = f"{data['district']}, Bangladesh"
                if any(s in lower_msg for s in ["sadar", "sodor", "sador", "sadore", "sodore", "সদর", "সদরে"]):
                    matched_loc = f"{data['district']} Sadar, {data['district']}"
            else:
                matched_loc = f"{clean_name}, {data['district']}"
            matched_district = data["district"]
            lat = data["lat"]
            lng = data["lng"]
            loc_matched = True
            break

    # 2. Extract People Count (strip decimal coordinates first so 20.4355 never becomes 20 people)
    msg_no_decimals = re.sub(r'-?\d+\.\d+', ' ', lower_msg)
    people_count = 1
    people_match = re.search(r'(\d+)\s*(?:জন|jon|manush|people|person|persons|family|poribar|পরিবার)', msg_no_decimals)
    if people_match:
        try:
            val = int(people_match.group(1))
            people_count = max(1, min(val, 250))
        except Exception:
            people_count = 1
    else:
        # Handle "10 atka" / "10 attka" cleanly without confusing dates/latitudes
        num_matches = re.findall(r'\b(\d{1,3})\b', msg_no_decimals)
        if num_matches:
            try:
                candidate = int(num_matches[0])
                if 1 <= candidate <= 100:
                    people_count = candidate
            except Exception:
                pass

    # 3. Extract Critical Needs
    critical_needs = []
    need_patterns = [
        ("bridge_collapse", ["bridge", "ব্রিজ", "ভেঙে", "ভেঙ্গে", "ভাঙা", "ভাঙ্গে", "venge", "bhenge", "bhanga", "collapse", "collapsed", "sako", "সাঁকো", "কালভার্ট", "culvert"]),
        ("rescue_boat", ["boat", "বোট", "নৌকা", "nouka", "trawler", "ট্রলার", "rescue", "উদ্ধার", "attka", "atka", "আটকা", "আটকে"]),
        ("drinking_water", ["water", "পানি", "pani", "khabar pani", "পানীয় জল", "mineral water"]),
        ("food", ["food", "খাবার", "khabar", "shukna khabar", "শুকনা খাবার", "biscuit", "chira"]),
        ("medical", [
            "medical", "ডাক্তার", "ঔষধ", "ওষুধ", "doctor", "medicine", "oushodh", "osudh", "injured",
            "shishu", "infant", "baby", "baccha", "বাচ্চা", "pregnant", "pregnent", "gorvoboti",
            "garvoboti", "গর্ববতী", "গর্ভবতী", "briddho", "বৃদ্ধ", "rogi", "রোগী"
        ]),
        ("shelter", ["shelter", "আশ্রয়", "ashroy", "chhad", "ছাদ", "roof", "tola", "তলা"]),
    ]

    for need_key, keywords in need_patterns:
        if any(kw in lower_msg for kw in keywords):
            critical_needs.append(need_key)

    if not critical_needs:
        critical_needs = ["rescue_boat", "drinking_water"]

    # 4. Compute Severity Score (1 to 5) & Priority Level
    is_urgent_high = any(w in lower_msg for w in [
        "ডুবে", "submerged", "dube", "roof", "ছাদ", "chhad", "পানি উঠছে", "pani uthtese",
        "পানি বাড়ছে", "pani barche", "দ্রুত", "taratari", "urgent",
        "infant", "shishu", "শিশু", "pregnant", "pregnent", "gorvoboti", "garvoboti",
        "গর্ববতী", "গর্ভবতী", "emergency", "মরবে", "critical", "danger",
        "পানিবন্দি", "pani bondi", "3 তলা", "2 তলা", "3 tola", "2 tola"
    ])

    is_life_threatening = any(w in lower_msg for w in [
        "dube geche", "ডুবে গেছে", "pani buke", "বুক পানি", "chade pani", "bachte chai",
        "বাঁচতে চাই", "help immediately", "জরুরি", "জরুরী", "mora", "die",
        "ভেঙে", "ভেঙ্গে", "ভাঙা", "collapse", "bridge", "ব্রিজ",
        "pregnant", "pregnent", "গর্ভবতী", "gorvoboti"
    ])

    if is_life_threatening or (is_urgent_high and people_count >= 10) or "bridge_collapse" in critical_needs:
        severity = 5
    elif is_urgent_high or "medical" in critical_needs:
        severity = 4
    elif "rescue_boat" in critical_needs or people_count > 4:
        severity = 3
    else:
        severity = 2

    priority_map = {1: "LOW", 2: "LOW", 3: "MEDIUM", 4: "HIGH", 5: "CRITICAL"}
    priority_level = priority_map.get(severity, "MEDIUM")

    precision = "default_hub"
    if loc_matched:
        precision = "sector_centroid"

    return {
        "location": matched_loc,
        "district": matched_district,
        "people_count": people_count,
        "critical_needs": critical_needs,
        "severity_score": severity,
        "priority_level": priority_level,
        "lat": lat,
        "lng": lng,
        "location_precision": precision
    }


def _extract_landmark_candidate(message: str) -> Optional[str]:
    lower_msg = (message or "").lower()
    for token, normalized_place in SUBLOCALITY_HINTS.items():
        if token in lower_msg:
            return normalized_place

    match = LANDMARK_SPLIT_REGEX.search(message or "")
    if not match:
        return None
    phrase = match.group(1).strip()
    tokens = [t.lower() for t in re.split(r'\s+', phrase)]
    if all(t in COMMON_GENERIC_TOKENS or t in BANGLADESH_FLOOD_COORDINATES or t.isdigit() for t in tokens):
        return None
    return phrase


def _extract_unknown_place_tokens(message: str) -> Optional[str]:
    """Pulls candidate town/upazila words when message didn't match static Bangladesh hubs."""
    cleaned = re.sub(r'https?://\S+', ' ', convert_bangla_digits(message or ""))
    cleaned = re.sub(r'-?\d+\.\d+', ' ', cleaned)
    cleaned = re.sub(r'\b\d+\b', ' ', cleaned)
    words = [w.strip(".,!?:;\"'()[]{}") for w in re.split(r'\s+', cleaned)]
    candidates = [
        w for w in words
        if len(w) >= 3 and w.lower() not in BANGLISH_STOPWORDS
    ]
    if not candidates:
        return None
    return " ".join(candidates[:2])


async def geocode_landmark_nominatim(query_text: str, district: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Queries OpenStreetMap Nominatim for any Bangladesh town, upazila, bazaar, or landmark."""
    use_dist = district and district != "Bangladesh"
    query = (
        f"{query_text}, {district}, Bangladesh"
        if use_dist and district.lower() not in query_text.lower()
        else f"{query_text}, Bangladesh"
    )
    try:
        async with httpx.AsyncClient(timeout=2.8, headers=NOMINATIM_HEADERS) as client:
            res = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "jsonv2", "countrycodes": "bd", "limit": 1, "accept-language": "en"}
            )
            items = res.json() if res.status_code == 200 else []
            if not items and not use_dist and " " in query_text.strip():
                first_word = query_text.strip().split()[0]
                fallback_q = f"{first_word}, Bangladesh"
                res2 = await client.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={"q": fallback_q, "format": "jsonv2", "countrycodes": "bd", "limit": 1, "accept-language": "en"}
                )
                items = res2.json() if res2.status_code == 200 else []
        if items:
            item = items[0]
            lat = float(item["lat"])
            lng = float(item["lon"])
            if _is_inside_bangladesh(lat, lng):
                short_name = (item.get("name") or query_text).strip()
                display = item.get("display_name", "")
                resolved_dist = district if use_dist else "Bangladesh"
                if not use_dist and display:
                    for part in [p.strip() for p in display.split(",")]:
                        clean_p = part.replace(" District", "").replace(" Zila", "").strip()
                        if clean_p.lower() in BANGLADESH_FLOOD_COORDINATES:
                            resolved_dist = BANGLADESH_FLOOD_COORDINATES[clean_p.lower()]["district"]
                            break
                return {
                    "location": f"{short_name}, {resolved_dist}" if resolved_dist != short_name else short_name,
                    "district": resolved_dist,
                    "lat": lat,
                    "lng": lng
                }
    except Exception as err:
        logger.debug(f"Nominatim landmark lookup skipped ({err})")
    return None


async def reverse_geocode_coordinates(lat: float, lng: float) -> Dict[str, str]:
    """Resolves exact Bangladesh GPS pin into human-readable neighborhood/upazila and district."""
    best_dist = "Bangladesh"
    best_area = "GPS Coordinate"
    min_d2 = float("inf")
    for key, info in BANGLADESH_FLOOD_COORDINATES.items():
        d2 = (info["lat"] - lat) ** 2 + (info["lng"] - lng) ** 2
        if d2 < min_d2:
            min_d2 = d2
            best_dist = info["district"]
            best_area = key.replace("_sylhet", "").title()

    try:
        async with httpx.AsyncClient(timeout=2.8, headers=NOMINATIM_HEADERS) as client:
            res = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lng, "format": "jsonv2", "zoom": 16, "accept-language": "en"}
            )
        if res.status_code == 200:
            data = res.json()
            addr = data.get("address") or {}
            spot = (
                addr.get("neighbourhood")
                or addr.get("suburb")
                or addr.get("village")
                or addr.get("road")
                or addr.get("hamlet")
                or addr.get("town")
                or addr.get("city_district")
                or best_area
            )
            district = (
                addr.get("state_district")
                or addr.get("county")
                or addr.get("city")
                or best_dist
            )
            district = district.replace(" District", "").replace(" Zila", "").strip()
            if not district.isascii():
                district = best_dist
            return {
                "location": f"{spot}, {district} [GPS]",
                "district": district
            }
    except Exception as err:
        logger.debug(f"Reverse geocode fallback to nearest hub ({err})")

    return {
        "location": f"{best_area} ({lat:.4f}, {lng:.4f}) [GPS]",
        "district": best_dist
    }


async def parse_sos_message(message: str) -> Dict[str, Any]:
    """
    Parses unstructured SOS messages across all 64 Bangladesh districts.
    Extracts embedded coordinates, runs Gemini if configured, or combines
    nationwide gazetteer + OpenStreetMap Nominatim landmark resolution.
    """
    # Check explicit embedded decimal coordinates inside Bangladesh first
    coords_pair = extract_bd_coordinates_from_text(message)
    if coords_pair:
        base = parse_with_heuristics(message)
        rev = await reverse_geocode_coordinates(coords_pair[0], coords_pair[1])
        base["lat"] = coords_pair[0]
        base["lng"] = coords_pair[1]
        base["location"] = rev["location"]
        base["district"] = rev["district"]
        base["location_precision"] = "gps"
        return base

    api_key = os.environ.get("GEMINI_API_KEY")

    if api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            prompt = f"""
You are an emergency disaster response dispatch AI for Bangladesh flood rescue.
Analyze this emergency SOS message written in Bengali, Banglish, or English anywhere in Bangladesh:

SOS MESSAGE:
"{message}"

Extract the following structured JSON output:
{{
  "location": "string (specific village/union/upazila/district/landmark)",
  "district": "string (actual Bangladesh district name e.g. Feni, Barishal, Dhaka, Sylhet, Kurigram, Khulna)",
  "people_count": integer (default 1 if unspecified; never use coordinate decimals as people count),
  "critical_needs": ["rescue_boat", "medical", "food", "drinking_water", "shelter"],
  "severity_score": integer (1 to 5, where 5 is critical/submerged/infants/pregnant),
  "priority_level": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "lat": float (latitude inside Bangladesh 20.5 to 26.7),
  "lng": float (longitude inside Bangladesh 88.0 to 92.8)
}}
Only return valid JSON. No markdown ticks.
"""
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
            )

            if response and response.text:
                cleaned_text = response.text.strip()
                if cleaned_text.startswith("```json"):
                    cleaned_text = cleaned_text[7:]
                if cleaned_text.endswith("```"):
                    cleaned_text = cleaned_text[:-3]
                parsed = json.loads(cleaned_text.strip())

                if not parsed.get("district"):
                    parsed["district"] = "Bangladesh"
                if not parsed.get("people_count") or parsed.get("people_count") < 1:
                    parsed["people_count"] = 1
                if not parsed.get("severity_score") or not (1 <= parsed.get("severity_score") <= 5):
                    parsed["severity_score"] = 4
                if not parsed.get("lat") or not parsed.get("lng"):
                    parsed["lat"] = 23.6850
                    parsed["lng"] = 90.3563
                parsed.setdefault("location_precision", "llm_landmark")
                logger.info("Gemini API structured extraction successful for message.")
                return parsed
        except Exception as e:
            logger.warning(f"Gemini API parse failed or not reachable: {e}. Falling back to domain heuristics.")

    # Heuristic parser across all 64 districts + OpenStreetMap refinement
    heuristic_res = parse_with_heuristics(message)

    landmark = _extract_landmark_candidate(message)
    if landmark:
        refined = await geocode_landmark_nominatim(landmark, heuristic_res["district"])
        if refined and refined["location"].lower() != heuristic_res["district"].lower():
            heuristic_res["location"] = refined["location"]
            heuristic_res["district"] = refined["district"]
            heuristic_res["lat"] = refined["lat"]
            heuristic_res["lng"] = refined["lng"]
            heuristic_res["location_precision"] = "landmark"
            return heuristic_res

    if heuristic_res["location_precision"] == "default_hub":
        unknown_candidate = _extract_unknown_place_tokens(message)
        if unknown_candidate:
            refined = await geocode_landmark_nominatim(unknown_candidate, None)
            if refined:
                heuristic_res["location"] = refined["location"]
                heuristic_res["district"] = refined["district"]
                heuristic_res["lat"] = refined["lat"]
                heuristic_res["lng"] = refined["lng"]
                heuristic_res["location_precision"] = "landmark"

    return heuristic_res
