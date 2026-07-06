"""
Generates a synthetic historical dataset of civic reports — mostly
resolved, a few still open — written into both Firestore and BigQuery.
This is what makes the dashboard, the RAG chat's get_report_stats tool,
and the prediction model all demo-able instead of empty.

Run once, after bigquery_schema.sql and scripts/seed_wards.py:

    python scripts/generate_synthetic_reports.py
"""

import os
import random
import sys
import uuid
from datetime import datetime, timedelta, timezone

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv  # noqa: E402

load_dotenv()

from google.cloud import bigquery, firestore  # noqa: E402

from app.wards import WARDS  # noqa: E402

PROJECT_ID = os.environ["GCP_PROJECT_ID"]
BQ_TABLE = f"{PROJECT_ID}.civicpulse.reports"

N_REPORTS = 800
DAYS_BACK = 270

CATEGORIES = ["pothole", "streetlight", "garbage", "water", "other"]
CATEGORY_WEIGHTS = [0.30, 0.25, 0.25, 0.15, 0.05]
SEVERITY_WEIGHTS = [0.10, 0.35, 0.30, 0.18, 0.07]  # skewed toward low/mid severity

DEPARTMENT_BY_CATEGORY = {
    "pothole": "Roads & Infrastructure",
    "streetlight": "Street Lighting & Electrical",
    "garbage": "Solid Waste Management",
    "water": "Water Supply & Sewerage",
    "other": "General Administration",
}

# Median resolution days per category, before severity/ward adjustment.
BASE_RESOLUTION_DAYS = {"pothole": 6, "streetlight": 8, "garbage": 2, "water": 5, "other": 10}

# Some wards are systemically slower — simulates real backlog variation
# instead of every ward behaving identically. Seeded per-ward so this is
# reproducible across runs.
WARD_SLOWNESS = {w.id: random.Random(w.id).uniform(0.8, 1.4) for w in WARDS}

STREETS = ["MG Road", "Station Road", "Bhagwan Nagar", "Vijapur Road", "Salgar Colony", "Ashok Chowk", "Kumbhari Naka"]


def _sample_severity() -> int:
    return random.choices([1, 2, 3, 4, 5], weights=SEVERITY_WEIGHTS)[0]


def _sample_resolution_days(category: str, severity: int, ward_id: str) -> float:
    base = BASE_RESOLUTION_DAYS[category]
    severity_factor = {1: 1.3, 2: 1.1, 3: 1.0, 4: 0.6, 5: 0.3}[severity]
    mean_days = base * severity_factor * WARD_SLOWNESS[ward_id]
    # Gamma distribution: realistic right-skewed spread around the mean.
    return max(round(random.gammavariate(3.0, mean_days / 3.0), 1), 0.5)


def _summary_for(category: str, street: str) -> str:
    templates = {
        "pothole": f"Pothole reported on {street} causing traffic disruption.",
        "streetlight": f"Streetlight outage reported near {street}.",
        "garbage": f"Uncollected garbage piling up near {street}.",
        "water": f"Water leak reported along {street}.",
        "other": f"Civic issue reported near {street}.",
    }
    return templates[category]


def generate_row(created_at: datetime) -> dict:
    category = random.choices(CATEGORIES, weights=CATEGORY_WEIGHTS)[0]
    ward = random.choice(WARDS)
    severity = _sample_severity()
    street = random.choice(STREETS)
    resolution_days = _sample_resolution_days(category, severity, ward.id)
    is_resolved = random.random() < 0.9
    resolved_at = created_at + timedelta(days=resolution_days) if is_resolved else None

    return {
        "report_id": str(uuid.uuid4()),
        "description": _summary_for(category, street),
        "category": category,
        "severity": severity,
        "department": DEPARTMENT_BY_CATEGORY[category],
        "summary": _summary_for(category, street),
        "evidence": "Synthetic seed data — no real evidence recorded.",
        "ward": ward.id,
        "lat": ward.center_lat + random.uniform(-0.01, 0.01),
        "lng": ward.center_lng + random.uniform(-0.01, 0.01),
        "status": "resolved" if is_resolved else random.choice(["open", "in_progress"]),
        "source": "synthetic",
        "created_at": created_at,
        "resolved_at": resolved_at,
        "resolution_days": resolution_days if is_resolved else None,
        "predicted_resolution_days": None,
        "escalation_risk": None,
    }


def write_to_bigquery(rows: list[dict]) -> None:
    client = bigquery.Client()
    payload = [
        {**row, "created_at": row["created_at"].isoformat(), "resolved_at": row["resolved_at"].isoformat() if row["resolved_at"] else None}
        for row in rows
    ]
    chunk_size = 200  # stay under BigQuery's streaming-insert request size limits
    for i in range(0, len(payload), chunk_size):
        chunk = payload[i : i + chunk_size]
        errors = client.insert_rows_json(BQ_TABLE, chunk)
        if errors:
            print(f"BigQuery errors on rows {i}-{i + len(chunk)}: {errors}")
    print(f"Inserted {len(rows)} synthetic reports into BigQuery.")


def write_to_firestore(rows: list[dict]) -> None:
    db = firestore.Client()
    batch = db.batch()
    for i, row in enumerate(rows, start=1):
        doc = {**row, "id": row["report_id"], "photo_url": None}
        batch.set(db.collection("reports").document(row["report_id"]), doc)
        if i % 400 == 0:  # stay under Firestore's 500-write batch limit
            batch.commit()
            batch = db.batch()
    batch.commit()
    print(f"Seeded {len(rows)} synthetic reports into Firestore.")


def main() -> None:
    now = datetime.now(timezone.utc)
    rows = [generate_row(now - timedelta(days=random.uniform(0, DAYS_BACK))) for _ in range(N_REPORTS)]
    write_to_bigquery(rows)
    write_to_firestore(rows)


if __name__ == "__main__":
    main()
