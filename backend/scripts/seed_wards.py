"""
Seeds the static ward list into both Firestore and BigQuery.
Run once, after the schema exists in both:

    python scripts/seed_wards.py
"""

import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv  # noqa: E402

load_dotenv()

from google.cloud import bigquery, firestore  # noqa: E402

from app.wards import WARDS  # noqa: E402


def seed_firestore() -> None:
    db = firestore.Client()
    for ward in WARDS:
        db.collection("wards").document(ward.id).set(
            {"name": ward.name, "center_lat": ward.center_lat, "center_lng": ward.center_lng}
        )
    print(f"Seeded {len(WARDS)} wards into Firestore.")


def seed_bigquery() -> None:
    client = bigquery.Client()
    table = f"{os.environ['GCP_PROJECT_ID']}.civicpulse.wards"
    rows = [
        {"ward_id": w.id, "name": w.name, "center_lat": w.center_lat, "center_lng": w.center_lng} for w in WARDS
    ]
    errors = client.insert_rows_json(table, rows)
    if errors:
        print(f"BigQuery seed errors: {errors}")
    else:
        print(f"Seeded {len(rows)} wards into BigQuery.")


if __name__ == "__main__":
    seed_firestore()
    seed_bigquery()
