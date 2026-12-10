"""
Reproducible SOS NLP & Location Grounding Benchmark Suite
Tests location resolution, people count extraction, critical needs detection,
and bridge-collapse hazard classification across unstructured Bangla, Banglish,
and English disaster messages WITHOUT GPS coordinates.

Usage:
    python backend/evaluate_parser.py
"""

import sys
import os
import time

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from backend.services.ai_parser import parse_with_heuristics

TEST_CORPUS = [
    # Bangla messages
    {
        "msg": "ফেনী পরশুরাম ৩ তলায় ১০ জন আটকা, খাবার ও বোট লাগবে দ্রুত",
        "expected_district": "Feni",
        "expected_loc_token": "Parshuram",
        "expected_people": 10,
        "expected_needs": ["rescue_boat", "food"],
        "min_severity": 4,
    },
    {
        "msg": "ফুলগাজী বাজারে ১৫ জন পানিবন্দি, জরুরি নৌকা আর খাওয়ার পানি চাই",
        "expected_district": "Feni",
        "expected_loc_token": "Fulgazi",
        "expected_people": 15,
        "expected_needs": ["rescue_boat", "drinking_water"],
        "min_severity": 4,
    },
    {
        "msg": "সিলেট গোয়াইনঘাটে ৬ জন ছাদে আটকা, বাচ্চা অসুস্থ ডাক্তার লাগবে",
        "expected_district": "Sylhet",
        "expected_loc_token": "Gowainghat",
        "expected_people": 6,
        "expected_needs": ["medical", "shelter"],
        "min_severity": 4,
    },
    {
        "msg": "লাকসামে ৮ জন আটকা পড়েছে, শুকনা খাবার দরকার",
        "expected_district": "Comilla",
        "expected_loc_token": "Laksham",
        "expected_people": 8,
        "expected_needs": ["food"],
        "min_severity": 3,
    },
    {
        "msg": "ছাগলনাইয়া এলাকায় ১২ জন মানুষের জরুরি ঔষধ ও খাবার পানি প্রয়োজন",
        "expected_district": "Feni",
        "expected_loc_token": "Chhagalnaiya",
        "expected_people": 12,
        "expected_needs": ["medical", "drinking_water"],
        "min_severity": 4,
    },
    # Phonetic Banglish messages (colloquial misspellings, no GPS)
    {
        "msg": "Feni sadore 3 tolai 10 jon pani te atka, bacha ache, rescue boat dorkar",
        "expected_district": "Feni",
        "expected_loc_token": "Feni",
        "expected_people": 10,
        "expected_needs": ["rescue_boat"],
        "min_severity": 3,
    },
    {
        "msg": "fulgachi bridge ti venge geche, pani barche",
        "expected_district": "Feni",
        "expected_loc_token": "Fulgazi",
        "expected_people": 1,
        "expected_needs": ["bridge_collapse"],
        "min_severity": 5,
    },
    {
        "msg": "laksham a 10 jon atka poreche, boat ar khabar lagbe",
        "expected_district": "Comilla",
        "expected_loc_token": "Laksham",
        "expected_people": 10,
        "expected_needs": ["rescue_boat", "food"],
        "min_severity": 3,
    },
    {
        "msg": "porshuram a 5 jon roof e atke ache, pani uthtese",
        "expected_district": "Feni",
        "expected_loc_token": "Parshuram",
        "expected_people": 5,
        "expected_needs": ["shelter"],
        "min_severity": 4,
    },
    {
        "msg": "burichang e 20 jon manush bonnay atka, doctor ar water dorkar",
        "expected_district": "Comilla",
        "expected_loc_token": "Burichang",
        "expected_people": 20,
        "expected_needs": ["medical", "drinking_water"],
        "min_severity": 4,
    },
    # English disaster messages
    {
        "msg": "Sylhet Gowainghat Jaflong road submerged, 8 people trapped on rooftop, infant fever medical needed",
        "expected_district": "Sylhet",
        "expected_loc_token": "Gowainghat",
        "expected_people": 8,
        "expected_needs": ["medical", "shelter"],
        "min_severity": 4,
    },
    {
        "msg": "Sunamganj Chhatak 14 people stranded near flooded levee, urgent rescue boat required",
        "expected_district": "Sunamganj",
        "expected_loc_token": "Chhatak",
        "expected_people": 14,
        "expected_needs": ["rescue_boat"],
        "min_severity": 3,
    },
    {
        "msg": "Daganbhuiyan flood shelter running out of drinking water and food for 25 families",
        "expected_district": "Feni",
        "expected_loc_token": "Daganbhuiyan",
        "expected_people": 25,
        "expected_needs": ["drinking_water", "food"],
        "min_severity": 3,
    },
    {
        "msg": "Companiganj Sylhet bridge collapsed, main road cut off emergency!",
        "expected_district": "Sylhet",
        "expected_loc_token": "Companiganj",
        "expected_people": 1,
        "expected_needs": ["bridge_collapse"],
        "min_severity": 5,
    },
    {
        "msg": "Noakhali Senbagh 9 people trapped inside house, water rising rapidly need boat",
        "expected_district": "Noakhali",
        "expected_loc_token": "Senbagh",
        "expected_people": 9,
        "expected_needs": ["rescue_boat"],
        "min_severity": 3,
    },
]


def main():
    total = len(TEST_CORPUS)
    loc_hits = 0
    district_hits = 0
    people_hits = 0
    needs_hits = 0
    severity_hits = 0

    t0 = time.perf_counter()
    print("=" * 72)
    print(f"FloodAction AI - SOS Parser Benchmark ({total} GPS-less Messages)")
    print("=" * 72)

    for idx, case in enumerate(TEST_CORPUS, start=1):
        res = parse_with_heuristics(case["msg"])
        loc_ok = case["expected_loc_token"].lower() in res["location"].lower()
        dist_ok = res["district"].lower() == case["expected_district"].lower()
        ppl_ok = res["people_count"] == case["expected_people"]
        needs_ok = all(n in res["critical_needs"] for n in case["expected_needs"])
        sev_ok = res["severity_score"] >= case["min_severity"]

        loc_hits += int(loc_ok)
        district_hits += int(dist_ok)
        people_hits += int(ppl_ok)
        needs_hits += int(needs_ok)
        severity_hits += int(sev_ok)

        status = "PASS" if (loc_ok and dist_ok and ppl_ok and needs_ok and sev_ok) else "PARTIAL"
        print(
            f"[{idx:02d}] {status:<7} | Loc: {res['location']:<24} | Ppl: {res['people_count']:>2} | "
            f"Sev: {res['severity_score']}/5 | Lat/Lng: ({res['lat']:.4f}, {res['lng']:.4f})"
        )

    elapsed_ms = (time.perf_counter() - t0) * 1000
    print("-" * 72)
    print(f"Location Token Grounding Accuracy : {loc_hits}/{total} ({loc_hits/total*100:.1f}%)")
    print(f"District Classification Accuracy  : {district_hits}/{total} ({district_hits/total*100:.1f}%)")
    print(f"Headcount Exact Match Accuracy    : {people_hits}/{total} ({people_hits/total*100:.1f}%)")
    print(f"Critical Needs Recall             : {needs_hits}/{total} ({needs_hits/total*100:.1f}%)")
    print(f"Severity Threshold Alignment      : {severity_hits}/{total} ({severity_hits/total*100:.1f}%)")
    print(f"Total Local Corpus Latency        : {elapsed_ms:.2f} ms ({elapsed_ms/total:.3f} ms/msg)")
    print("=" * 72)


if __name__ == "__main__":
    main()
