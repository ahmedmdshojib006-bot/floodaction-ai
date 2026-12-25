import os
import re
import json
import logging
from typing import Dict, Any, Optional
import httpx

logger = logging.getLogger("FloodAction.AIParser")

NOMINATIM_HEADERS = {
    "User-Agent": "FloodActionAI-EmergencyDispatch/2.0 (ahmedmdshojib006@gmail.com)"
}

# Known geographic coordinates for Bangladesh flood vulnerable districts & upazilas
BANGLADESH_FLOOD_COORDINATES = {
    # Feni District
    "parshuram": {"district": "Feni", "lat": 23.2125, "lng": 91.4361},
    "fulgazi": {"district": "Feni", "lat": 23.1672, "lng": 91.4285},
    "chhagalnaiya": {"district": "Feni", "lat": 23.0361, "lng": 91.5186},
    "daganbhuiyan": {"district": "Feni", "lat": 22.9352, "lng": 91.3056},
    "sonagazi": {"district": "Feni", "lat": 22.8500, "lng": 91.3833},
    "feni": {"district": "Feni", "lat": 23.0159, "lng": 91.3976},
    "muhuri": {"district": "Feni", "lat": 23.1800, "lng": 91.4400},

    # Noakhali District
    "companiganj": {"district": "Noakhali", "lat": 22.8681, "lng": 91.2828},
    "senbagh": {"district": "Noakhali", "lat": 22.9861, "lng": 91.2333},
    "begumganj": {"district": "Noakhali", "lat": 22.9469, "lng": 91.1000},
    "kabirhat": {"district": "Noakhali", "lat": 22.8417, "lng": 91.1944},
    "subarnachar": {"district": "Noakhali", "lat": 22.6833, "lng": 91.1333},
    "maijdee": {"district": "Noakhali", "lat": 22.8712, "lng": 91.0973},
    "noakhali": {"district": "Noakhali", "lat": 22.8696, "lng": 91.0993},

    # Comilla District
    "burichang": {"district": "Comilla", "lat": 23.5500, "lng": 91.1300},
    "brahmanpara": {"district": "Comilla", "lat": 23.6167, "lng": 91.1167},
    "debidwar": {"district": "Comilla", "lat": 23.6000, "lng": 90.9833},
    "chauddagram": {"district": "Comilla", "lat": 23.2167, "lng": 91.3167},
    "muradnagar": {"district": "Comilla", "lat": 23.6333, "lng": 90.9667},
    "laksham": {"district": "Comilla", "lat": 23.2417, "lng": 91.1250},
    "manoharganj": {"district": "Comilla", "lat": 23.1833, "lng": 91.1167},
    "nangalkot": {"district": "Comilla", "lat": 23.1611, "lng": 91.2000},
    "comilla": {"district": "Comilla", "lat": 23.4607, "lng": 91.1809},
    "gumti": {"district": "Comilla", "lat": 23.5200, "lng": 91.1500},

    # Sylhet & Sunamganj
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

BANGLA_DIGITS_MAP = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
}

# Patterns indicating a specific sub-location landmark inside the message
LANDMARK_SPLIT_REGEX = re.compile(
    r'([A-Za-z0-9\u0980-\u09FF\-\']+(?:\s+[A-Za-z0-9\u0980-\u09FF\-\']+){0,2}\s+'
    r'(?:bazar|bazare|বাজার|বাজারে|road|rd|রোড|রোডে|more|mor|মোড়|মোড়ে|school|স্কুল|স্কুলে|college|কলেজ|hospital|হাসপাতাল|char|চর|para|পাড়া|ward|ওয়ার্ড|union|ইউনিয়ন|bridge|ব্রিজ|gate|গেট|hat|হাট|masjid|মসজিদ|madrasa|মাদ্রাসা|station|স্টেশন))',
    re.IGNORECASE
)

COMMON_GENERIC_TOKENS = {
    "feni", "sadar", "sodor", "sodore", "sadore", "ফেনী", "সদর", "সদরে",
    "school", "chade", "chad", "ছাদ", "ছাদে", "tola", "tolai", "তলা", "তলায়"
}


def convert_bangla_digits(text: str) -> str:
    for bn, en in BANGLA_DIGITS_MAP.items():
        text = text.replace(bn, en)
    return text


def _is_inside_bangladesh(lat: float, lng: float) -> bool:
    return 20.5 <= lat <= 26.7 and 88.0 <= lng <= 92.8


def parse_with_heuristics(message: str) -> Dict[str, Any]:
    """Intelligent NLP heuristic parser for emergency flood messages in Bangla/Banglish/English."""
    clean_msg = convert_bangla_digits(message)
    lower_msg = clean_msg.lower()

    # 1. Detect Location (disambiguate duplicate upazila names like Companiganj in Sylhet vs Noakhali)
    matched_loc = "Feni District"
    matched_district = "Feni"
    lat = 23.0159
    lng = 91.3976
    loc_matched = False

    has_sylhet_hint = any(s in lower_msg for s in ["sylhet", "সিলেট", "bholaganj", "ভোলাগঞ্জ"])

    key_aliases = {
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
        "noakhali": ["noakhali", "নোয়াখালী"],
        "burichang": ["burichang", "বুড়িচং"],
        "laksham": ["laksham", "laksam", "লাকসাম", "লাকসামের", "লাকশাম", "লাকশামের"],
        "manoharganj": ["manoharganj", "monoharganj", "মনোহরগঞ্জ", "মনোহরগঞ্জের"],
        "nangalkot": ["nangalkot", "নাঙ্গলকোট", "নাঙ্গলকোটের"],
        "comilla": ["comilla", "কুমিল্লা"],
        "gumti": ["gumti", "গোমতী", "গোমতি"],
        "gowainghat": ["gowainghat", "গোয়াইনঘাট", "গোয়াইনঘাটের"],
        "sylhet": ["sylhet", "সিলেট", "সিলেটের"],
        "sunamganj": ["sunamganj", "সুনামগঞ্জ"],
        "chhatak": ["chhatak", "ছাতক"]
    }

    for key, data in BANGLADESH_FLOOD_COORDINATES.items():
        if key == "companiganj" and has_sylhet_hint:
            continue
        aliases = key_aliases.get(key, [key])
        if key == "companiganj_sylhet" and has_sylhet_hint and any(
            a in lower_msg for a in key_aliases["companiganj"]
        ):
            matched_loc = f"Companiganj, {data['district']}"
            matched_district = data["district"]
            lat = data["lat"]
            lng = data["lng"]
            loc_matched = True
            break

        if any(alias in lower_msg for alias in aliases):
            clean_name = "Companiganj" if key == "companiganj_sylhet" else key.replace("_", " ").title()
            matched_loc = f"{clean_name}, {data['district']}"
            matched_district = data["district"]
            lat = data["lat"]
            lng = data["lng"]
            loc_matched = True
            break

    # 2. Extract People Count
    people_count = 1
    people_match = re.search(r'(\d+)\s*(?:জন|jon|manush|people|person|persons|family|poribar|পরিবার)', lower_msg)
    if people_match:
        try:
            val = int(people_match.group(1))
            people_count = max(1, min(val, 250))
        except Exception:
            people_count = 1
    else:
        num_matches = re.findall(r'\b(\d{1,3})\b', lower_msg)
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

    return {
        "location": matched_loc,
        "district": matched_district,
        "people_count": people_count,
        "critical_needs": critical_needs,
        "severity_score": severity,
        "priority_level": priority_level,
        "lat": lat,
        "lng": lng,
        "location_precision": "sector_centroid" if loc_matched else "default_hub"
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
    "char elahi": "Char Elahi",
    "jaflong": "Jaflong",
    "bishnakandi": "Bishnakandi",
    "tamabil": "Tamabil",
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
    if all(t in COMMON_GENERIC_TOKENS for t in tokens):
        return None
    return phrase


async def geocode_landmark_nominatim(query_text: str, district: str) -> Optional[Dict[str, Any]]:
    """Queries OpenStreetMap Nominatim for specific roads, bazaars, or schools in Bangladesh."""
    query = f"{query_text}, {district}, Bangladesh" if district and district.lower() not in query_text.lower() else f"{query_text}, Bangladesh"
    try:
        async with httpx.AsyncClient(timeout=2.5, headers=NOMINATIM_HEADERS) as client:
            res = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "jsonv2", "countrycodes": "bd", "limit": 1, "accept-language": "en"}
            )
        if res.status_code == 200:
            items = res.json()
            if items:
                item = items[0]
                lat = float(item["lat"])
                lng = float(item["lon"])
                if _is_inside_bangladesh(lat, lng):
                    short_name = (item.get("name") or query_text).strip()
                    return {
                        "location": f"{short_name}, {district}",
                        "lat": lat,
                        "lng": lng
                    }
    except Exception as err:
        logger.debug(f"Nominatim landmark lookup skipped ({err})")
    return None


async def reverse_geocode_coordinates(lat: float, lng: float) -> Dict[str, str]:
    """Resolves exact Telegram GPS pin into human-readable neighborhood/upazila and district."""
    best_dist = "Feni"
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
    Parses unstructured SOS messages.
    Uses Gemini API (gemini-2.5-flash) if GEMINI_API_KEY is available.
    Enhances specific landmark phrases via OpenStreetMap Nominatim when no exact GPS pin is attached.
    """
    api_key = os.environ.get("GEMINI_API_KEY")

    if api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            prompt = f"""
You are an emergency disaster response dispatch AI for Bangladesh flood rescue.
Analyze this emergency SOS message written in Bengali, Banglish, or English:

SOS MESSAGE:
"{message}"

Extract the following structured JSON output:
{{
  "location": "string (specific village/union/upazila/district/landmark)",
  "district": "string (one of Feni, Noakhali, Sylhet, Comilla, Sunamganj, Chittagong, etc.)",
  "people_count": integer (default 1 if unspecified),
  "critical_needs": ["rescue_boat", "medical", "food", "drinking_water", "shelter"],
  "severity_score": integer (1 to 5, where 5 is critical/submerged/infants/pregnant),
  "priority_level": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "lat": float (latitude near location in Bangladesh, e.g. 23.0 to 25.1),
  "lng": float (longitude near location in Bangladesh, e.g. 91.0 to 92.4)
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
                    parsed["district"] = "Feni"
                if not parsed.get("people_count") or parsed.get("people_count") < 1:
                    parsed["people_count"] = 1
                if not parsed.get("severity_score") or not (1 <= parsed.get("severity_score") <= 5):
                    parsed["severity_score"] = 4
                if not parsed.get("lat") or not parsed.get("lng"):
                    parsed["lat"] = 23.0159
                    parsed["lng"] = 91.3976
                parsed.setdefault("location_precision", "llm_landmark")
                logger.info("Gemini API structured extraction successful for message.")
                return parsed
        except Exception as e:
            logger.warning(f"Gemini API parse failed or not reachable: {e}. Falling back to domain heuristics.")

    # Fallback heuristic parser + optional OpenStreetMap landmark refinement
    heuristic_res = parse_with_heuristics(message)
    landmark = _extract_landmark_candidate(message)
    if landmark:
        refined = await geocode_landmark_nominatim(landmark, heuristic_res["district"])
        if refined:
            heuristic_res["location"] = refined["location"]
            heuristic_res["lat"] = refined["lat"]
            heuristic_res["lng"] = refined["lng"]
            heuristic_res["location_precision"] = "landmark"

    return heuristic_res
