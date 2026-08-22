import csv

INPUT_FILE = "data/sample_products.tsv"

with open(INPUT_FILE, encoding="utf-8") as f:
    reader = csv.DictReader(f, delimiter="\t")
    print("Columns:", reader.fieldnames)
    rows = list(reader)
    print(f"Row count: {len(rows)}")
    print()
    for r in rows:
        print(repr(r.get("Mfg_Part_Num")))