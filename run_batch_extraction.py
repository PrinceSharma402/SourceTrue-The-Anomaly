import csv
import time
from extraction import extract_attributes

INPUT_FILE = "data/sample_products.tsv"
OUTPUT_FILE = "data/ai_predictions.csv"

CSV_COLUMNS = [
    "Mfg_Part_Num", "Part_Desc", "pred_manufacturer", "pred_brand",
    "pred_mpn", "pred_classpath", "pred_short_description",
    "evidence", "confidence", "trust_state",
]

# Our validation is built on dishwasher_ground_truth.csv, which covers
# exactly these 10 MPNs. INPUT_FILE is the full product catalog, so we
# filter down to just these rows - otherwise we'd burn API calls running
# the dishwasher-tuned prompt against decking/abrasives/etc rows too.
TARGET_MPNS = {
    "PDSH4816AF",
    "WDTS7024RZ",
    "KDFM404KPS",
    "PDT715SYVFS",
    "LDPH5554D",
    "PDD415PYYFS",
    "KDTS424SBE",
    "KDTS324SPS",
    "KDPS624SJP",
    "KDTS624SBE",
}


def run_batch():
    with open(INPUT_FILE, encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter="\t")
        all_products = list(reader)

    products = [p for p in all_products if p["Mfg_Part_Num"] in TARGET_MPNS]

    print(f"Loaded {len(all_products)} products from {INPUT_FILE}")
    print(f"Filtered to {len(products)} target dishwasher MPNs")

    missing = TARGET_MPNS - {p["Mfg_Part_Num"] for p in products}
    if missing:
        print(f"  WARNING: {len(missing)} target MPN(s) not found in {INPUT_FILE}: {sorted(missing)}")

    rows = []
    for i, product in enumerate(products, 1):
        part_desc = product["Part_Desc"]
        manuf = product.get("Part_Manuf", "")
        brand = product.get("E1_Brand", "")

        print(f"[{i}/{len(products)}] Extracting: {part_desc[:60]}...")

        try:
            row = extract_attributes(product["Mfg_Part_Num"], part_desc, manuf, brand)
        except Exception as e:
            # Don't let one failed API call kill the whole batch
            print(f"  ERROR on this row: {e}")
            row = {col: "" for col in CSV_COLUMNS}
            row["Mfg_Part_Num"] = product["Mfg_Part_Num"]
            row["Part_Desc"] = part_desc

        rows.append(row)
        time.sleep(2)  # slightly longer delay to stay safely under free-tier RPM limits

    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nDone. Wrote {len(rows)} rows to {OUTPUT_FILE}")


if __name__ == "__main__":
    run_batch()