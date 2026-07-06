"""
Streams a copy of each report into BigQuery right after it's written to
Firestore, so the two stores update together.

This dual-write is the pragmatic choice for a short build — one code
path, no extra infrastructure. The Firestore-to-BigQuery Firebase
Extension does the same job automatically via a Cloud Function trigger
if you want a more "real" ingestion pipeline later.
"""

import os
from datetime import datetime
from typing import Optional

from google.cloud import bigquery

_client = bigquery.Client()
_TABLE = f"{os.environ['GCP_PROJECT_ID']}.civicpulse.reports"


def insert_report_row(
    *,
    report_id: str,
    description: str,
    category: str,
    severity: int,
    department: str,
    summary: str,
    evidence: str,
    ward: str,
    lat: float,
    lng: float,
    status: str,
    created_at: datetime,
    source: str = "live",
    predicted_resolution_days: Optional[float] = None,
) -> None:
    row = {
        "report_id": report_id,
        "description": description,
        "category": category,
        "severity": severity,
        "department": department,
        "summary": summary,
        "evidence": evidence,
        "ward": ward,
        "lat": lat,
        "lng": lng,
        "status": status,
        "source": source,
        "created_at": created_at.isoformat(),
        "resolved_at": None,
        "resolution_days": None,
        "predicted_resolution_days": predicted_resolution_days,
        "escalation_risk": None,
    }
    errors = _client.insert_rows_json(_TABLE, [row])
    if errors:
        # Don't fail the citizen's request over an analytics-sync hiccup —
        # Firestore is still the source of truth. Log it and move on.
        print(f"BigQuery insert errors for report {report_id}: {errors}")
