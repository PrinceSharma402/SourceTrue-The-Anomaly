"""
SourceTrue - AI Extraction Module (Dishwasher category, Gemini-powered)

This is an adaptation of the original Decking extraction script
(extraction.py) for a new category and a new model provider:

  Category: -> DISHWASHER
  Provider: -> Google Gemini

Validation is built on dishwasher_ground_truth.csv, which covers these
10 MPNs (pulled from the Unihack sample dataset):
    PDSH4816AF, WDTS7024RZ, KDFM404KPS, PDT715SYVFS, LDPH5554D,
    PDD415PYYFS, KDTS424SBE, KDTS324SPS, KDPS624SJP, KDTS624SBE

Output format matches the shared ai_predictions.csv columns exactly:
    Mfg_Part_Num, Part_Desc, pred_manufacturer, pred_brand, pred_mpn,
    pred_classpath, pred_short_description, evidence, confidence, trust_state

Notes on the mapping (dishwasher sample rows are very short/terse -
usually just "<MPN> <Brand?> Dishwasher <Color/Finish> [- Display Only]"):
    - pred_mpn: left null unless a distinct MPN (different from
      Mfg_Part_Num) is clearly present in the text.
    - pred_classpath: holds the Dishwasher-specific attributes (Brand/
      Model line, Color/Finish, Listing Status e.g. "Display Only") as a
      single structured path string, since the CSV has no separate columns
      for those.
    - evidence / confidence: ONE combined value per row - evidence is a
      summary of what was matched, confidence is the average across all
      fields that had evidence.
    - trust_state: left blank - this is filled in by the validation layer
      after checking against dishwasher_ground_truth.csv, not by extraction.

SETUP:
    pip install google-genai
    export GEMINI_API_KEY="your-key-here"

    python extraction_dishwasher_gemini.py            # calls live Gemini API
    python extraction_dishwasher_gemini.py --dry-run   # no network/API key
                                                        # needed, uses a stub
                                                        # response to verify
                                                        # the pipeline logic
"""

import os
import sys
import csv
import json
import argparse

MODEL = "gemini-1.5-flash"

SYSTEM_PROMPT = """You are an extraction engine for SourceTrue, a product-data \
enrichment system. You extract structured attributes from short, messy \
Dishwasher product descriptions/listings.

CONTEXT ON THE DATA FORMAT (learned from real sample rows):
- Rows are terse, e.g. "PDSH4816AF Dishwasher SS - Display Only",
  "PDT715SYVFS Ge Dishwasher SS", "LDPH5554D LG Dishwasher BSS",
  "KDTS424SBE Kitchen Aid Dishwasher Bk", "KDPS624SJP Dishwasher Juniper - Display Only".
- The leading token is usually the Mfg_Part_Num itself, not a separate MPN.
- A brand name sometimes appears literally in the text right before or
  after the word "Dishwasher" (e.g. "Ge", "LG", "Kitchen Aid"). If no
  brand word is present, leave brand null - do not guess from the MPN
  prefix alone unless you are confident (note lower confidence if inferred).
- Color/finish is usually a short code right after "Dishwasher":
  SS = Stainless Steel, BSS = Black Stainless Steel, Bk = Black,
  Wh = White, Bl = Black. Expand these to their full names in the value,
  but keep the raw code in the evidence field.
- "- Display Only" or "Display Only" indicates listing_status = "Display Only".
  If absent, listing_status should be null (do not assume "New").
- A trailing word after the color code that is not a known color/status
  code (e.g. "Juniper") is likely a model/style line name - capture it as
  model_line, not as color.
- The manufacturer/distributor field passed in (e.g. "Appliance Dealers
  Cooperative (APPDE)") is a DISTRIBUTOR/reseller, not the appliance
  manufacturer - do NOT copy it into pred_manufacturer unless the text
  itself confirms it is also the OEM.

STRICT RULE: Only extract what's directly supported by the input text. Do \
not invent facts. If a field has no evidence, leave it null - never guess.

Output ONLY valid JSON (no prose, no markdown fences) with this exact shape:
{
  "manufacturer": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "brand": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "mpn": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "color_finish": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "model_line": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "listing_status": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>},
  "short_description": {"value": <string or null>, "evidence": <string or null>, "confidence": <float 0.0-1.0>}
}
"""


def build_user_prompt(part_desc: str, manufacturer_field: str = "", brand_field: str = "") -> str:
    return f"""Raw input to extract from:

Part_Desc: {part_desc}
Distributor/Manufacturer field (if present): {manufacturer_field or "(blank)"}
Brand field (if present): {brand_field or "(blank)"}

Extract the fields per the schema. Remember: no evidence -> null, not a guess."""


def _clean_json_text(raw_text: str) -> str:
    raw_text = raw_text.strip()
    if raw_text.startswith("```"):
        raw_text = raw_text.removeprefix("```json").removeprefix("```")
        raw_text = raw_text.removesuffix("```")
    return raw_text.strip()


def call_gemini(part_desc: str, manufacturer_field: str = "", brand_field: str = "") -> dict:
    """Raw call to Gemini, returns the parsed per-field JSON (internal use)."""
    from google import genai
    from google.genai import types

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Export it before running, e.g.\n"
            "  export GEMINI_API_KEY='your-key-here'"
        )

    client = genai.Client(api_key=api_key)

    response = client.models.generate_content(
        model=MODEL,
        contents=build_user_prompt(part_desc, manufacturer_field, brand_field),
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            max_output_tokens=1200,
            temperature=0,
        ),
    )

    raw_text = _clean_json_text(response.text)
    return _parse_or_fallback(raw_text)


def _stub_gemini_response(part_desc: str, manufacturer_field: str = "", brand_field: str = "") -> dict:
    """
    Deterministic stand-in for the Gemini call, used with --dry-run so the
    rest of the pipeline (prompt building, JSON parsing, CSV writing) can be
    verified without network access or an API key.
    """
    text = part_desc

    brand_map = {
        "Kitchen Aid": "KitchenAid",
        "KitchenAid": "KitchenAid",
        "Ge": "GE",
        "GE": "GE",
        "LG": "LG",
    }
    brand_value, brand_evidence = None, None
    for token, canon in brand_map.items():
        if token in text:
            brand_value, brand_evidence = canon, token
            break

    color_map = {"BSS": "Black Stainless Steel", "SS": "Stainless Steel", "Bk": "Black", "Wh": "White"}
    color_value, color_evidence = None, None
    for code, full in color_map.items():
        if f" {code}" in text or text.endswith(code):
            color_value, color_evidence = full, code
            break

    listing_status = "Display Only" if "Display Only" in text else None

    return {
        "manufacturer": {"value": None, "evidence": None, "confidence": 0.0},
        "brand": {"value": brand_value, "evidence": brand_evidence, "confidence": 0.7 if brand_value else 0.0},
        "mpn": {"value": None, "evidence": None, "confidence": 0.0},
        "color_finish": {"value": color_value, "evidence": color_evidence, "confidence": 0.8 if color_value else 0.0},
        "model_line": {"value": None, "evidence": None, "confidence": 0.0},
        "listing_status": {
            "value": listing_status,
            "evidence": "Display Only" if listing_status else None,
            "confidence": 0.9 if listing_status else 0.0,
        },
        "short_description": {"value": text, "evidence": text, "confidence": 0.5},
    }


def _parse_or_fallback(raw_text: str) -> dict:
    fields = ["manufacturer", "brand", "mpn", "color_finish", "model_line",
              "listing_status", "short_description"]
    try:
        return json.loads(raw_text)
    except json.JSONDecodeError:
        fallback = {f: {"value": None, "evidence": None, "confidence": 0.0} for f in fields}
        fallback["_extraction_error"] = raw_text[:500]
        return fallback


def build_classpath(fields: dict) -> str:
    """
    Combines the Dishwasher-specific attributes into one readable path
    string for the pred_classpath column, since the CSV has no separate
    columns for Brand/Color/Model Line/Status.
    e.g. "Dishwasher > KitchenAid > Stainless Steel > Display Only"
    """
    parts = ["Dishwasher"]
    for key in ["brand", "color_finish", "model_line", "listing_status"]:
        val = fields.get(key, {}).get("value")
        if val:
            parts.append(str(val))
    return " > ".join(parts)


def build_combined_evidence(fields: dict) -> str:
    """Combines all per-field evidence into one summary string for the evidence column."""
    pieces = []
    for key, data in fields.items():
        if key.startswith("_"):
            continue
        if data.get("evidence"):
            pieces.append(f"{key}: '{data['evidence']}'")
    return "; ".join(pieces) if pieces else None


def build_combined_confidence(fields: dict) -> float:
    """Averages confidence across fields that actually had evidence (skips nulls)."""
    scores = [
        data.get("confidence", 0.0)
        for key, data in fields.items()
        if not key.startswith("_") and data.get("value") is not None
    ]
    return round(sum(scores) / len(scores), 2) if scores else 0.0


def extract_attributes(mfg_part_num: str, part_desc: str, manufacturer_field: str = "",
                        brand_field: str = "", dry_run: bool = False) -> dict:
    """
    Runs extraction and returns a row matching the shared CSV columns:
    Mfg_Part_Num, Part_Desc, pred_manufacturer, pred_brand, pred_mpn,
    pred_classpath, pred_short_description, evidence, confidence, trust_state
    """
    if dry_run:
        fields = _stub_gemini_response(part_desc, manufacturer_field, brand_field)
    else:
        fields = call_gemini(part_desc, manufacturer_field, brand_field)

    return {
        "Mfg_Part_Num": mfg_part_num,
        "Part_Desc": part_desc,
        "pred_manufacturer": fields.get("manufacturer", {}).get("value"),
        "pred_brand": fields.get("brand", {}).get("value"),
        "pred_mpn": fields.get("mpn", {}).get("value"),
        "pred_classpath": build_classpath(fields),
        "pred_short_description": fields.get("short_description", {}).get("value"),
        "evidence": build_combined_evidence(fields),
        "confidence": build_combined_confidence(fields),
        "trust_state": "",  # left blank - validation layer fills this in
    }


# The 10 dishwasher MPNs that dishwasher_ground_truth.csv validates against,
# with their Part_Desc / distributor field pulled from the Unihack sample dataset.
DISHWASHER_ROWS = [
    {"Mfg_Part_Num": "PDSH4816AF", "Part_Desc": "PDSH4816AF Dishwasher SS - Display Only",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "WDTS7024RZ", "Part_Desc": "WDTS7024RZ Dishwasher SS - Display Only",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "KDFM404KPS", "Part_Desc": "KDFM404KPS Dishwasher SS",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "PDT715SYVFS", "Part_Desc": "PDT715SYVFS Ge Dishwasher SS",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "LDPH5554D", "Part_Desc": "LDPH5554D LG Dishwasher BSS",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "PDD415PYYFS", "Part_Desc": "PDD415PYYFS GE Dishwasher SS",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "KDTS424SBE", "Part_Desc": "KDTS424SBE Kitchen Aid Dishwasher Bk",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "KDTS324SPS", "Part_Desc": "KDTS324SPS Kitchen Aid Dishwasher SS",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "KDPS624SJP", "Part_Desc": "KDPS624SJP Dishwasher Juniper - Display Only",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
    {"Mfg_Part_Num": "KDTS624SBE", "Part_Desc": "KDTS624SBE Dishwasher BO Display Only",
     "manufacturer_field": "Appliance Dealers Cooperative (APPDE)"},
]

CSV_COLUMNS = ["Mfg_Part_Num", "Part_Desc", "pred_manufacturer", "pred_brand", "pred_mpn",
               "pred_classpath", "pred_short_description", "evidence", "confidence", "trust_state"]


def run(output_path: str, dry_run: bool = False):
    rows = []
    for item in DISHWASHER_ROWS:
        print(f"Extracting {item['Mfg_Part_Num']} ...", file=sys.stderr)
        row = extract_attributes(
            mfg_part_num=item["Mfg_Part_Num"],
            part_desc=item["Part_Desc"],
            manufacturer_field=item["manufacturer_field"],
            dry_run=dry_run,
        )
        rows.append(row)

    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {output_path}", file=sys.stderr)
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract dishwasher attributes with Gemini.")
    parser.add_argument("--output", default="ai_predictions.csv",
                         help="Path to write the predictions CSV to.")
    parser.add_argument("--dry-run", action="store_true",
                         help="Skip the live Gemini call and use a local stub, "
                              "to verify the pipeline without network/API key.")
    args = parser.parse_args()

    run(args.output, dry_run=args.dry_run)