import io
import csv
import openpyxl
import uvicorn
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
import pandas as pd

from pipeline import (
    process_product,
    load_ground_truth,
    load_state,
    save_state,
    calculate_batch_metrics,
    normalize_manufacturer,
    normalize_brand,
    map_taxonomy,
    generate_descriptions,
    STATE_FILE_PATH,
    DELIVERY_TEMPLATE_PATH,
    PROJECT_ROOT,
    IS_VERCEL
)

app = FastAPI(title="SourceTrue - Product Enrichment & Trust Validation")

from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
import logging

logger = logging.getLogger("server")

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request, exc: StarletteHTTPException):
    logger.exception("HTTPException occurred: %s", str(exc))
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": "HTTP error occurred",
            "details": exc.detail
        }
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc: RequestValidationError):
    logger.exception("RequestValidationError occurred: %s", str(exc))
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": "Validation error occurred",
            "details": exc.errors()
        }
    )

@app.exception_handler(Exception)
async def global_exception_handler(request, exc: Exception):
    logger.exception("Exception occurred: %s", str(exc))
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Pipeline execution failed",
            "details": str(exc)
        }
    )


# Pre-populate state from predictions CSV if processed_state.json doesn't exist
def init_state():
    if not STATE_FILE_PATH.exists():
        predictions_csv = PROJECT_ROOT / "data/ai_predictions.csv"
        if not predictions_csv.exists():
            predictions_csv = PROJECT_ROOT / "data/cleaned/ai_predictions.csv"
        if predictions_csv.exists():
            try:
                gt_db = load_ground_truth()
                items = []
                with open(predictions_csv, encoding="utf-8") as f:
                    reader = csv.DictReader(f)
                    for row in reader:
                        # Reconstruct raw_extraction and process row
                        mpn = row["Mfg_Part_Num"]
                        desc = row["Part_Desc"]
                        item = process_product(
                            mfg_part_num=mpn,
                            part_desc=desc,
                            distributor=row.get("Part_Manuf", ""),
                            brand_field=row.get("E1_Brand", ""),
                            gt_db=gt_db
                        )
                        # Retain actual predicted values from CSV if they were loaded
                        for key in ["pred_manufacturer", "pred_brand", "pred_mpn", "pred_classpath", "pred_short_description", "evidence", "confidence", "trust_state"]:
                            if key in row and row[key] is not None:
                                if key == "confidence":
                                    item["csv_row"][key] = float(row[key])
                                else:
                                    item["csv_row"][key] = row[key]
                        
                        # Re-calculate trust state and status using CSV values
                        gt = gt_db.get(mpn.strip())
                        if gt:
                            from pipeline import validate_field
                            mfr_status = validate_field(item["csv_row"]["pred_manufacturer"], gt["manufacturer"])
                            brand_status = validate_field(item["csv_row"]["pred_brand"], gt["brand"])
                            mpn_status = validate_field(item["csv_row"]["pred_mpn"], gt["mpn"])
                            classpath_status = validate_field(item["csv_row"]["pred_classpath"], gt["classpath"])
                            short_desc_status = validate_field(item["csv_row"]["pred_short_description"], gt["short_description"])
                            
                            statuses = [mfr_status, brand_status, mpn_status, classpath_status, short_desc_status]
                            
                            if all(s == "MATCH" for s in statuses):
                                trust = "VERIFIED"
                            elif "MISMATCH" in statuses:
                                trust = "CONFLICTED"
                            else:
                                trust = "UNSUPPORTED"
                                
                            matches = sum(s == "MATCH" for s in statuses)
                            item["validation_score"] = round(matches / len(statuses), 2)
                            item["csv_row"]["trust_state"] = trust
                            item["needs_human_review"] = trust != "VERIFIED"
                            item["validation_statuses"] = {
                                "manufacturer": mfr_status,
                                "brand": brand_status,
                                "mpn": mpn_status,
                                "classpath": classpath_status,
                                "short_description": short_desc_status
                            }
                            
                            # Update issue reasons
                            issues = []
                            for field, status in item["validation_statuses"].items():
                                if status == "MISMATCH":
                                    issues.append(f"{field}: CONFLICT")
                                elif status == "MISSING_PREDICTION":
                                    issues.append(f"{field}: MISSING")
                            item["issue_reasons"] = " | ".join(issues) if issues else "NONE"
                        
                        items.append(item)
                save_state(items)
            except Exception as e:
                print(f"Error initializing state from CSV: {e}")

init_state()

@app.get("/")
def get_index():
    return FileResponse(PROJECT_ROOT / "index.html", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})

@app.get("/script.js")
def get_script():
    return FileResponse(PROJECT_ROOT / "script.js", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})

@app.get("/style1.css")
def get_style():
    return FileResponse(PROJECT_ROOT / "style1.css", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})

@app.get("/mock_ai_predictions_output.json")
def get_mock_json():
    # Return processed catalog formatted as expected by the original UI
    items = load_state()
    return {
        "category": "Dishwasher",
        "source": "Live database",
        "owner": "Prince - Integration Engine",
        "items": items
    }

# API Endpoint definitions
@app.get("/api/products")
def get_products():
    """Returns the current list of processed products."""
    return load_state()

class SingleEnrichRequest(BaseModel):
    mpn: str
    description: str
    manufacturer: Optional[str] = ""
    brand: Optional[str] = ""

@app.post("/api/enrich")
def enrich_product(req: SingleEnrichRequest):
    """Enriches a single product, saves/updates it in the state, and returns it."""
    if not req.mpn or not req.description:
        raise HTTPException(400, "MPN and description are required")
        
    gt_db = load_ground_truth()
    item = process_product(
        mfg_part_num=req.mpn,
        part_desc=req.description,
        distributor=req.manufacturer,
        brand_field=req.brand,
        gt_db=gt_db
    )
    
    # Save or update in state
    items = load_state()
    existing_idx = next((i for i, val in enumerate(items) if val["Mfg_Part_Num"] == req.mpn), None)
    if existing_idx is not None:
        items[existing_idx] = item
    else:
        items.append(item)
    save_state(items)
    
    return item

@app.post("/api/upload")
def upload_dataset(file: UploadFile = File(...)):
    """Upload endpoint accepting CSV/XLSX/XLS. Runs extraction, validation and returns results."""
    filename = file.filename
    ext = Path(filename).suffix.lower()
    
    if ext not in [".csv", ".xlsx", ".xls"]:
        raise HTTPException(400, "Supported formats: .csv, .xlsx, .xls")
        
    file_bytes = file.file.read()
    rows = []
    
    try:
        if ext == ".csv":
            content = file_bytes.decode("utf-8")
            reader = csv.DictReader(io.StringIO(content))
            for r in reader:
                rows.append(dict(r))
        else:
            wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
            ws = wb.active
            header = [cell.value for cell in ws[1]]
            for row in ws.iter_rows(min_row=2, values_only=True):
                if any(row):  # skip completely blank rows
                    rows.append(dict(zip(header, row)))
    except Exception as e:
        raise HTTPException(400, f"Error parsing file: {e}")
        
    if not rows:
        raise HTTPException(400, "Dataset is empty")
        
    # Map headers to standard fields (case-insensitive checks)
    headers = list(rows[0].keys())
    mpn_col = next((h for h in headers if str(h).strip().lower() in ["mfg_part_num", "part_num", "part_number", "mpn", "sku", "my_part_number"]), None)
    desc_col = next((h for h in headers if str(h).strip().lower() in ["part_desc", "part_description", "description", "desc", "title", "name"]), None)
    mfr_col = next((h for h in headers if str(h).strip().lower() in ["part_manuf", "manufacturer", "manuf", "distributor", "manufacturer_name"]), None)
    brand_col = next((h for h in headers if str(h).strip().lower() in ["brand", "e1_brand", "unilog_brand", "dib_brand", "brand_name"]), None)
    
    if not mpn_col or not desc_col:
        raise HTTPException(400, f"Missing required columns. Found headers: {headers}. Need columns representing MPN and Description.")
        
    gt_db = load_ground_truth()
    
    from concurrent.futures import ThreadPoolExecutor
    
    def process_row(row):
        mpn = str(row.get(mpn_col) or "").strip()
        desc = str(row.get(desc_col) or "").strip()
        if not mpn or not desc:
            return None
            
        mfr = str(row.get(mfr_col) or "").strip()
        brand = str(row.get(brand_col) or "").strip()
        
        return process_product(
            mfg_part_num=mpn,
            part_desc=desc,
            distributor=mfr,
            brand_field=brand,
            gt_db=gt_db
        )
        
    with ThreadPoolExecutor() as executor:
        results = list(executor.map(process_row, rows))
        
    processed_items = [item for item in results if item is not None]
        
    # Save the processed items to local state (replaces previous batch)
    save_state(processed_items)
    
    # Update data/cleaned/ai_predictions.csv as pipeline target
    predictions_csv = Path("/tmp/ai_predictions.csv") if IS_VERCEL else PROJECT_ROOT / "data/cleaned/ai_predictions.csv"
    predictions_csv.parent.mkdir(parents=True, exist_ok=True)
    with open(predictions_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["Mfg_Part_Num", "Part_Desc", "pred_manufacturer", "pred_brand", "pred_mpn", "pred_classpath", "pred_short_description", "evidence", "confidence", "trust_state"]
        )
        writer.writeheader()
        for item in processed_items:
            writer.writerow(item["csv_row"])
            
    metrics = calculate_batch_metrics(processed_items)
    
    return {
        "status": "COMPLETED",
        "filename": filename,
        "metrics": metrics,
        "items": processed_items
    }

@app.post("/api/process-default")
def process_default():
    """Runs pipeline on data/sample_products.tsv as default run."""
    try:
        tsv_path = PROJECT_ROOT / "data/sample_products.tsv"
        if not tsv_path.exists():
            raise HTTPException(404, "Default dataset sample_products.tsv not found")
            
        rows = []
        with open(tsv_path, encoding="utf-8") as f:
            reader = csv.DictReader(f, delimiter="\t")
            for r in reader:
                rows.append(dict(r))
                
        gt_db = load_ground_truth()
        processed_items = []
        
        # Run AI extraction in parallel to prevent Vercel serverless timeout (10s limit)
        from concurrent.futures import ThreadPoolExecutor
        
        def run_enrichment(row):
            mpn = row.get("Mfg_Part_Num", "").strip()
            desc = row.get("Part_Desc", "").strip()
            if not mpn or not desc:
                return None
            mfr = row.get("Part_Manuf", "").strip()
            brand = row.get("E1_Brand", "").strip()
            
            return process_product(
                mfg_part_num=mpn,
                part_desc=desc,
                distributor=mfr,
                brand_field=brand,
                gt_db=gt_db
            )
            
        with ThreadPoolExecutor() as executor:
            results = list(executor.map(run_enrichment, rows))
            
        processed_items = [item for item in results if item is not None]
        
        save_state(processed_items)
        
        predictions_csv = Path("/tmp/ai_predictions.csv") if IS_VERCEL else PROJECT_ROOT / "data/cleaned/ai_predictions.csv"
        predictions_csv.parent.mkdir(parents=True, exist_ok=True)
        with open(predictions_csv, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(
                f,
                fieldnames=["Mfg_Part_Num", "Part_Desc", "pred_manufacturer", "pred_brand", "pred_mpn", "pred_classpath", "pred_short_description", "evidence", "confidence", "trust_state"]
            )
            writer.writeheader()
            for item in processed_items:
                writer.writerow(item["csv_row"])
                
        metrics = calculate_batch_metrics(processed_items)
        return {
            "status": "COMPLETED",
            "filename": "sample_products.tsv",
            "metrics": metrics,
            "items": processed_items
        }
    except Exception as e:
        logger.exception("Error in process_default: %s", str(e))
        return JSONResponse(
            status_code=500,
            content={
                "ok": False,
                "error": "Pipeline Error",
                "detail": str(e)
            }
        )

class ResolveReviewRequest(BaseModel):
    mpn: str
    field: str
    accepted_value: str

@app.post("/api/review/resolve")
def resolve_review(req: ResolveReviewRequest):
    """Resolves an override decision in the review queue, updating state."""
    items = load_state()
    item = next((i for i in items if i["Mfg_Part_Num"] == req.mpn), None)
    
    if not item:
        raise HTTPException(404, f"Product with MPN {req.mpn} not found")
        
    field_map = {
        "manufacturer": "pred_manufacturer",
        "brand": "pred_brand",
        "mpn": "pred_mpn",
        "classpath": "pred_classpath",
        "short_description": "pred_short_description"
    }
    
    csv_field = field_map.get(req.field)
    if not csv_field:
        raise HTTPException(400, f"Invalid field override: {req.field}")
        
    # Apply override (normalize if needed)
    val = req.accepted_value
    if req.field == "manufacturer":
        val = normalize_manufacturer(val)
    elif req.field == "brand":
        val = normalize_brand(val)
    elif req.field == "classpath":
        val = map_taxonomy(val)
        
    item["csv_row"][csv_field] = val
    
    # Mark field as MATCH
    status_key = "short_description" if req.field == "short_description" else req.field
    item["validation_statuses"][status_key] = "MATCH"
    
    # Recalculate Trust Decision
    statuses = list(item["validation_statuses"].values())
    if all(s == "MATCH" for s in statuses):
        trust = "VERIFIED"
    elif "MISMATCH" in statuses:
        trust = "CONFLICTED"
    else:
        trust = "UNSUPPORTED"
        
    item["csv_row"]["trust_state"] = trust
    item["needs_human_review"] = trust != "VERIFIED"
    
    matches = sum(s == "MATCH" for s in statuses)
    item["validation_score"] = round(matches / len(statuses), 2)
    
    # Recalculate issue reasons
    issues = []
    for field, status in item["validation_statuses"].items():
        if status == "MISMATCH":
            issues.append(f"{field}: CONFLICT")
        elif status == "MISSING_PREDICTION":
            issues.append(f"{field}: MISSING")
    item["issue_reasons"] = " | ".join(issues) if issues else "NONE"
    
    save_state(items)
    return item

@app.get("/api/export")
def export_delivery_format():
    """Generates and streams the delivery-format CSV with blanked unsupported/conflicted fields."""
    items = load_state()
    
    # Load headers and template layout
    headers = []
    template_rows = []
    if DELIVERY_TEMPLATE_PATH.exists():
        with open(DELIVERY_TEMPLATE_PATH, encoding="utf-8") as f:
            reader = csv.reader(f)
            headers = next(reader)
            # Retain sample structure if needed, or keep header empty
    else:
        # Default fallback key headers
        headers = [
            "Mfg_Part_Num", "Part_Desc", "MANUFACTURER_NAME", "BRAND_NAME",
            "MANUFACTURER_PART_NUMBER", "Classpath", "MOBILE_DESC", "INVOICE_DESC",
            "SHORT_DESC", "LONG_DESC1", "RETAIL_DESC", "MFR URL"
        ]
        
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    
    for item in items:
        # Build row index based on header layout
        row = []
        statuses = item.get("validation_statuses", {})
        csv_row = item.get("csv_row", {})
        
        mfr_name = csv_row.get("pred_manufacturer") if statuses.get("manufacturer") == "MATCH" else ""
        brand_name = csv_row.get("pred_brand") if statuses.get("brand") == "MATCH" else ""
        mpn_name = csv_row.get("pred_mpn") if statuses.get("mpn") == "MATCH" else ""
        classpath_name = csv_row.get("pred_classpath") if statuses.get("classpath") == "MATCH" else ""
        
        # Descriptions
        desc_data = generate_descriptions(csv_row)
        desc_valid = statuses.get("short_description") == "MATCH"
        mobile_desc = desc_data["mobile"] if desc_valid else ""
        invoice_desc = desc_data["invoice"] if desc_valid else ""
        short_desc = desc_data["short"] if desc_valid else ""
        long_desc = desc_data["long"] if desc_valid else ""
        retail_desc = desc_data["retail"] if desc_valid else ""
        
        for h in headers:
            col = str(h).strip().lower()
            if col == "mfg_part_num":
                row.append(item["Mfg_Part_Num"])
            elif col == "part_desc":
                row.append(item["Part_Desc"])
            elif col in ["manufacturer_name", "part_manuf"]:
                row.append(mfr_name)
            elif col in ["brand_name", "e1_brand", "unilog_brand", "dib_brand"]:
                row.append(brand_name)
            elif col in ["manufacturer_part_number", "pred_mpn"]:
                row.append(mpn_name)
            elif col in ["classpath", "pred_classpath"]:
                row.append(classpath_name)
            elif col == "mobile_desc":
                row.append(mobile_desc)
            elif col == "invoice_desc":
                row.append(invoice_desc)
            elif col == "short_desc":
                row.append(short_desc)
            elif col in ["long_desc1", "long_desc"]:
                row.append(long_desc)
            elif col == "retail_desc":
                row.append(retail_desc)
            elif col in ["mfr url", "source_url"]:
                row.append(item.get("source_url", ""))
            else:
                row.append("") # Keep unrelated columns blank
        writer.writerow(row)
        
    output.seek(0)
    return StreamingResponse(
        io.StringIO(output.getvalue()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=sourcetrue_enriched_delivery.csv"}
    )

from fastapi import Request

@app.api_route("/{path_name:path}", methods=["GET", "POST", "PUT", "DELETE"])
def catch_all(request: Request, path_name: str):
    return {
        "received_path": path_name,
        "headers": dict(request.headers),
        "message": "Catch-all route triggered"
    }

if __name__ == "__main__":
    uvicorn.run("server:app", host="localhost", port=8000, reload=True)
