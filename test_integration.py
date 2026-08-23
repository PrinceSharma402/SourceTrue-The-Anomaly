import io
import csv
import json
import pytest
from fastapi.testclient import TestClient
import openpyxl

from server import app
from pipeline import load_ground_truth, load_state, save_state

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_state():
    # Save original state and restore after test
    original_state = load_state()
    # Initialize with clean state
    save_state([])
    yield
    save_state(original_state)

def test_process_default():
    """Tests the POST /api/process-default default pipeline endpoint."""
    response = client.post("/api/process-default")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert "metrics" in data
    assert "items" in data
    assert len(data["items"]) > 0
    
    # Check that predictions are matched and metrics are calculated
    metrics = data["metrics"]
    assert metrics["total_products"] == len(data["items"])
    assert "average_validation_score" in metrics

def test_csv_upload():
    """Tests uploading a CSV dataset to POST /api/upload."""
    # Create a small mock CSV string
    csv_data = (
        "Mfg_Part_Num,Part_Desc,E1_Brand,Part_Manuf\n"
        "PDSH4816AF,PDSH4816AF Dishwasher SS,Frigidaire,Appliance Dealers Cooperative\n"
        "WDTS7024RZ,WDTS7024RZ Dishwasher SS - Display Only,Whirlpool,Appliance Dealers Cooperative\n"
    )
    
    file = {"file": ("test_batch.csv", io.BytesIO(csv_data.encode("utf-8")), "text/csv")}
    response = client.post("/api/upload", files=file)
    assert response.status_code == 200
    
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert len(data["items"]) == 2
    
    # Check that predictions exist and validated fields are filled
    item = data["items"][0]
    assert item["Mfg_Part_Num"] == "PDSH4816AF"
    assert "csv_row" in item
    assert "validation_statuses" in item
    assert "trust_state" in item["csv_row"]

def test_xlsx_upload():
    """Tests uploading an XLSX dataset to POST /api/upload."""
    # Generate mock Excel file
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Mfg_Part_Num", "Part_Desc", "E1_Brand", "Part_Manuf"])
    ws.append(["KDFM404KPS", "KDFM404KPS Dishwasher SS", "KitchenAid", "Appliance Dealers Cooperative"])
    
    file_stream = io.BytesIO()
    wb.save(file_stream)
    file_stream.seek(0)
    
    file = {"file": ("test_batch.xlsx", file_stream, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
    response = client.post("/api/upload", files=file)
    assert response.status_code == 200
    
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert len(data["items"]) == 1
    assert data["items"][0]["Mfg_Part_Num"] == "KDFM404KPS"

def test_single_enrichment():
    """Tests enriching a single product via POST /api/enrich."""
    payload = {
        "mpn": "PDSH4816AF",
        "description": "PDSH4816AF Dishwasher SS",
        "manufacturer": "Appliance Dealers Cooperative",
        "brand": "Frigidaire"
    }
    response = client.post("/api/enrich", json=payload)
    assert response.status_code == 200
    
    data = response.json()
    assert data["Mfg_Part_Num"] == "PDSH4816AF"
    assert "validation_statuses" in data
    assert "pred_mpn" in data["csv_row"]

def test_review_resolution():
    """Tests resolving review items and overrides via POST /api/review/resolve."""
    # Seed state with one product having a conflict
    payload = {
        "mpn": "PDSH4816AF",
        "description": "PDSH4816AF Dishwasher SS",
        "manufacturer": "Appliance Dealers Cooperative",
        "brand": "Frigidaire"
    }
    client.post("/api/enrich", json=payload)
    
    # Resolve the conflict
    resolve_payload = {
        "mpn": "PDSH4816AF",
        "field": "manufacturer",
        "accepted_value": "Rheem Manufacturing"
    }
    response = client.post("/api/review/resolve", json=resolve_payload)
    assert response.status_code == 200
    
    data = response.json()
    assert data["Mfg_Part_Num"] == "PDSH4816AF"
    assert data["validation_statuses"]["manufacturer"] == "MATCH"
    assert data["csv_row"]["pred_manufacturer"] == "Rheem Manufacturing"

def test_export_delivery_format():
    """Tests downloading delivery format CSV via GET /api/export."""
    # Seed state
    payload = {
        "mpn": "PDSH4816AF",
        "description": "PDSH4816AF Dishwasher SS",
        "manufacturer": "Appliance Dealers Cooperative",
        "brand": "Frigidaire"
    }
    client.post("/api/enrich", json=payload)
    
    response = client.get("/api/export")
    assert response.status_code == 200
    assert response.headers["Content-Disposition"] == "attachment; filename=sourcetrue_enriched_delivery.csv"
    
    content = response.content.decode("utf-8")
    reader = csv.reader(io.StringIO(content))
    headers = next(reader)
    assert "Mfg_Part_Num" in headers
    assert "Part_Desc" in headers
    assert "MANUFACTURER_NAME" in headers
    
    rows = list(reader)
    assert len(rows) == 1
    assert rows[0][headers.index("Mfg_Part_Num")] == "PDSH4816AF"

def test_process_default_error(monkeypatch):
    """Tests that process-default returns a structured JSON error response on exception."""
    def mock_load_ground_truth():
        raise RuntimeError("Simulated Database Connection Failure")
    
    monkeypatch.setattr("server.load_ground_truth", mock_load_ground_truth)
    
    response = client.post("/api/process-default")
    assert response.status_code == 500
    data = response.json()
    assert data["ok"] is False
    assert data["error"] == "Pipeline Error"
    assert "Simulated Database Connection Failure" in data["detail"]

