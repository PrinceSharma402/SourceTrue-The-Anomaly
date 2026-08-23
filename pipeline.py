import os
import csv
import json
import math
from pathlib import Path
import pandas as pd
from extraction import extract_attributes

# Configuration & Paths
PROJECT_ROOT = Path(__file__).parent.resolve()
IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))

GROUND_TRUTH_PATH = PROJECT_ROOT / "data/reference/dishwasher_ground_truth.csv"
MANUAL_GT_PATH = PROJECT_ROOT / "data/reference/manual_ground_truth.csv"
DELIVERY_TEMPLATE_PATH = PROJECT_ROOT / "data/reference/Unihack_ Expected Output - Delivery Format.csv"

if IS_VERCEL:
    STATE_FILE_PATH = Path("/tmp/processed_state.json")
else:
    STATE_FILE_PATH = PROJECT_ROOT / "data/cleaned/processed_state.json"


# Pluggable modular hooks (can be extended/overridden later)
def normalize_manufacturer(value: str) -> str:
    """Pluggable manufacturer name normalization hook."""
    if not value:
        return ""
    val = value.strip()
    # Simple mapping rule as baseline
    mapping = {
        "ge": "GE",
        "lg": "LG",
        "kitchen aid": "KitchenAid",
        "kitchenaid": "KitchenAid",
        "rheem": "Rheem Manufacturing",
        "whirlpool": "Whirlpool Corporation"
    }
    return mapping.get(val.lower(), val)

def normalize_brand(value: str) -> str:
    """Pluggable brand name normalization hook."""
    if not value:
        return ""
    val = value.strip()
    mapping = {
        "ge": "GE",
        "lg": "LG",
        "kitchen aid": "KitchenAid",
        "kitchenaid": "KitchenAid",
        "frigidaire": "FRIGIDAIRE®",
        "whirlpool": "Whirlpool®"
    }
    return mapping.get(val.lower(), val)

def map_taxonomy(classpath: str) -> str:
    """Pluggable taxonomy mapping hook (converts custom path to Unilog path)."""
    if not classpath:
        return ""
    # Standard Unilog dishwasher path
    dishwasher_path = "Appliances & Consumer Electronics > Kitchen Appliances > Built-In Dishwashers"
    
    # Check if the classpath contains dishwasher
    if "dishwasher" in classpath.lower():
        return dishwasher_path
    return classpath

def generate_descriptions(row: dict) -> dict:
    """Pluggable description generation hook for delivery formats."""
    short_desc = row.get("pred_short_description", "")
    return {
        "mobile": short_desc,
        "invoice": short_desc,
        "short": short_desc,
        "long": short_desc,
        "retail": short_desc
    }

# Core Pipeline Operations
def load_ground_truth():
    """Loads and merges all ground truth definitions from reference files."""
    gt_db = {}
    
    # Load dishwasher ground truth
    if GROUND_TRUTH_PATH.exists():
        with open(GROUND_TRUTH_PATH, encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                mpn = row["Mfg_Part_Num"].strip()
                gt_db[mpn] = {
                    "manufacturer": row.get("manufacturer", ""),
                    "brand": row.get("brand", ""),
                    "mpn": row.get("mpn", ""),
                    "classpath": row.get("classpath", ""),
                    "short_description": row.get("short_description", ""),
                    "source_url": row.get("source_url", ""),
                    "gt_source": row.get("gt_source", "SUPPLIED_UNILOG")
                }
                
    # Load manual ground truth (can override or supplement)
    if MANUAL_GT_PATH.exists():
        with open(MANUAL_GT_PATH, encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                mpn = row["Mfg_Part_Num"].strip()
                gt_db[mpn] = {
                    "manufacturer": row.get("manufacturer", ""),
                    "brand": row.get("brand", ""),
                    "mpn": row.get("mpn", ""),
                    "classpath": row.get("classpath", ""),
                    "short_description": row.get("short_description", ""),
                    "source_url": row.get("source_url", ""),
                    "gt_source": "MANUFACTURER_VERIFIED"
                }
                
    return gt_db

def pd_isna(val):
    """Checks if a value is NA/NaN/empty."""
    if val is None:
        return True
    if isinstance(val, float) and math.isnan(val):
        return True
    val_str = str(val).strip()
    return val_str == "" or val_str == "nan" or val_str == "<NA>"

def validate_field(pred, expected):
    """Validates predicted field value against expected ground truth value."""
    if pd_isna(pred):
        return "MISSING_PREDICTION"
    if pd_isna(expected):
        return "MISSING_PREDICTION"
    if str(pred).strip().lower() == str(expected).strip().lower():
        return "MATCH"
    return "MISMATCH"

def parse_classpath_parts(classpath: str):
    """Helper to reconstruct raw_extraction color/status values from classpath."""
    parts = [p.strip() for p in classpath.split(">")]
    brand = parts[1] if len(parts) > 1 else ""
    color = parts[2] if len(parts) > 2 else ""
    status = parts[3] if len(parts) > 3 else ""
    return brand, color, status

def process_product(mfg_part_num: str, part_desc: str, distributor: str = "", brand_field: str = "", gt_db: dict = None) -> dict:
    """Runs extraction, validation and formats results for a single product."""
    if gt_db is None:
        gt_db = load_ground_truth()
        
    mfg_part_num = mfg_part_num.strip()
    part_desc = part_desc.strip()
    
    # Run AI Extraction Pipeline (checks live API key or falls back to dry-run stub)
    api_key = os.environ.get("GEMINI_API_KEY")
    dry_run = not bool(api_key)
    
    csv_row = extract_attributes(
        mfg_part_num=mfg_part_num,
        part_desc=part_desc,
        manufacturer_field=distributor,
        brand_field=brand_field,
        dry_run=dry_run
    )
    
    # Reconstruct raw_extraction dictionary for UI
    extracted_brand, extracted_color, extracted_status = parse_classpath_parts(csv_row["pred_classpath"])
    raw_extraction = {
        "manufacturer": {
            "value": csv_row["pred_manufacturer"],
            "evidence": csv_row["evidence"] if csv_row["pred_manufacturer"] else None,
            "confidence": csv_row["confidence"] if csv_row["pred_manufacturer"] else 0.0
        },
        "brand": {
            "value": csv_row["pred_brand"],
            "evidence": csv_row["evidence"] if csv_row["pred_brand"] else None,
            "confidence": csv_row["confidence"] if csv_row["pred_brand"] else 0.0
        },
        "mpn": {
            "value": csv_row["pred_mpn"],
            "evidence": csv_row["evidence"] if csv_row["pred_mpn"] else None,
            "confidence": csv_row["confidence"] if csv_row["pred_mpn"] else 0.0
        },
        "finish_color": {
            "value": extracted_color,
            "evidence": extracted_color,
            "confidence": csv_row["confidence"] if extracted_color else 0.0
        },
        "display_status": {
            "value": extracted_status,
            "evidence": extracted_status,
            "confidence": csv_row["confidence"] if extracted_status else 0.0
        }
    }
    
    # Perform Validation and Trust Layer Checks
    gt = gt_db.get(mfg_part_num)
    if gt:
        mfr_status = validate_field(csv_row["pred_manufacturer"], gt["manufacturer"])
        brand_status = validate_field(csv_row["pred_brand"], gt["brand"])
        mpn_status = validate_field(csv_row["pred_mpn"], gt["mpn"])
        classpath_status = validate_field(csv_row["pred_classpath"], gt["classpath"])
        short_desc_status = validate_field(csv_row["pred_short_description"], gt["short_description"])
        
        statuses = [mfr_status, brand_status, mpn_status, classpath_status, short_desc_status]
        
        # Determine Trust State
        if all(s == "MATCH" for s in statuses):
            trust_state = "VERIFIED"
        elif "MISMATCH" in statuses:
            trust_state = "CONFLICTED"
        else:
            trust_state = "UNSUPPORTED"
            
        matches = sum(s == "MATCH" for s in statuses)
        validation_score = round(matches / len(statuses), 2)
        source_url = gt.get("source_url", "")
    else:
        # No ground truth -> remains unsupported
        mfr_status = brand_status = mpn_status = classpath_status = short_desc_status = "MISSING_PREDICTION"
        trust_state = "UNSUPPORTED"
        validation_score = 0.0
        source_url = ""
        
    csv_row["trust_state"] = trust_state
    
    # Issues reasons list
    issue_reasons_list = []
    field_status_map = {
        "manufacturer": mfr_status,
        "brand": brand_status,
        "mpn": mpn_status,
        "classpath": classpath_status,
        "short_description": short_desc_status
    }
    for field, status in field_status_map.items():
        if status == "MISMATCH":
            issue_reasons_list.append(f"{field}: CONFLICT")
        elif status == "MISSING_PREDICTION":
            issue_reasons_list.append(f"{field}: MISSING")
            
    issue_reasons = " | ".join(issue_reasons_list) if issue_reasons_list else "NONE"
    
    expected_values = {
        "manufacturer": gt["manufacturer"] if gt else "",
        "brand": gt["brand"] if gt else "",
        "mpn": gt["mpn"] if gt else "",
        "classpath": gt["classpath"] if gt else "",
        "short_description": gt["short_description"] if gt else ""
    }
    
    return {
        "Mfg_Part_Num": mfg_part_num,
        "Part_Desc": part_desc,
        "raw_extraction": raw_extraction,
        "csv_row": csv_row,
        "validation_statuses": field_status_map,
        "validation_score": validation_score,
        "source_url": source_url,
        "expected_values": expected_values,
        "needs_human_review": trust_state != "VERIFIED",
        "issue_reasons": issue_reasons
    }

# State Management Helpers
def load_state() -> list:
    """Loads state of processed products from local JSON file."""
    if STATE_FILE_PATH.exists():
        try:
            with open(STATE_FILE_PATH, encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_state(items: list):
    """Saves state of processed products to local JSON file."""
    STATE_FILE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(STATE_FILE_PATH, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2)

def calculate_batch_metrics(items: list) -> dict:
    """Calculates overall metrics for the batch."""
    total = len(items)
    if total == 0:
        return {
            "total_products": 0,
            "predicted_products": 0,
            "verified_products": 0,
            "conflicted_products": 0,
            "unsupported_products": 0,
            "human_review_required": 0,
            "average_validation_score": 0.0,
            "prediction_coverage": 0.0,
            "evidence_coverage": 0.0
        }
        
    verified = sum(1 for i in items if i["csv_row"]["trust_state"] == "VERIFIED")
    conflicted = sum(1 for i in items if i["csv_row"]["trust_state"] == "CONFLICTED")
    unsupported = sum(1 for i in items if i["csv_row"]["trust_state"] == "UNSUPPORTED")
    review_required = sum(1 for i in items if i["needs_human_review"])
    
    avg_score = round(sum(i["validation_score"] for i in items) / total, 2)
    
    # Calculate coverage of non-empty predictions
    prediction_cols = ["pred_manufacturer", "pred_brand", "pred_mpn", "pred_classpath", "pred_short_description"]
    total_fields = total * len(prediction_cols)
    non_empty_fields = sum(
        sum(1 for col in prediction_cols if not pd_isna(i["csv_row"].get(col)))
        for i in items
    )
    prediction_coverage = round(non_empty_fields / total_fields, 2) if total_fields else 0.0
    
    # Calculate evidence coverage
    evidence_count = sum(1 for i in items if not pd_isna(i["csv_row"].get("evidence")))
    evidence_coverage = round(evidence_count / total, 2)
    
    return {
        "total_products": total,
        "predicted_products": total,  # all rows went through extraction
        "verified_products": verified,
        "conflicted_products": conflicted,
        "unsupported_products": unsupported,
        "human_review_required": review_required,
        "average_validation_score": avg_score,
        "prediction_coverage": prediction_coverage,
        "evidence_coverage": evidence_coverage
    }
