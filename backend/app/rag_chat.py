"""
The officials' NLQ chat. Gemini gets two tools:

- search_policy: semantic search over municipal SLA/escalation text (Chroma)
- get_report_stats: a parameterized BigQuery query over the reports warehouse

Gemini decides which tool(s) a question needs and synthesizes the final
answer. We never let it write raw SQL — get_report_stats only accepts a
handful of fixed, typed filters, and this module builds the actual query.
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from google import genai
from google.cloud import bigquery
from google.genai import types

from app.vector_store import search_policy_docs

PROJECT_ID = os.environ["GCP_PROJECT_ID"]
LOCATION = os.environ.get("GCP_LOCATION", "us-central1")
MODEL_NAME = "gemini-2.5-pro"
REPORTS_TABLE = f"{PROJECT_ID}.civicpulse.reports"

_client = genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION)
_bq = bigquery.Client()

SYSTEM_INSTRUCTION = """
You are a decision-support assistant for city officials using the
CivicPulse platform. You answer questions about civic issue reports —
volumes, trends, and locations — and about municipal escalation policy.

Use get_report_stats for anything about counts, trends, "top issues", or
specific wards, categories, statuses, or time windows. Use search_policy
for anything about SLAs, escalation rules, or "what should we do about X".
Use both if the question needs current numbers grounded in policy.

Answer in plain language an official can act on immediately: lead with
the number or the recommendation, not a description of what you looked
up. If a tool returns no data, say so plainly rather than guessing.
"""


def search_policy(query: str) -> str:
    """Search municipal escalation-policy and SLA documents for guidance
    relevant to a civic issue.

    Args:
      query: what to search for, e.g. "water leak escalation" or "pothole SLA".
    """
    results = search_policy_docs(query, top_k=3)
    if not results:
        return "No matching policy documents found."
    return "\n\n".join(f"[{r['department']}] {r['title']}: {r['body']}" for r in results)


def get_report_stats(
    ward: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    days: int = 30,
    limit: int = 5,
) -> str:
    """Get civic issue report counts and the most severe reports from the
    last N days, optionally filtered by ward, category, or status.

    Args:
      ward: ward ID to filter by, e.g. "ward-3". Omit for all wards.
      category: one of pothole, streetlight, garbage, water, other. Omit for all.
      status: one of open, in_progress, resolved. Omit for all.
      days: how many days back to look. Defaults to 30.
      limit: max number of individual reports to return. Defaults to 5.
    """
    since = datetime.now(timezone.utc) - timedelta(days=days)
    conditions = ["created_at >= @since"]
    params: list[bigquery.ScalarQueryParameter] = [bigquery.ScalarQueryParameter("since", "TIMESTAMP", since)]

    if ward:
        conditions.append("ward = @ward")
        params.append(bigquery.ScalarQueryParameter("ward", "STRING", ward))
    if category:
        conditions.append("category = @category")
        params.append(bigquery.ScalarQueryParameter("category", "STRING", category))
    if status:
        conditions.append("status = @status")
        params.append(bigquery.ScalarQueryParameter("status", "STRING", status))

    where_clause = " AND ".join(conditions)
    query = f"""
        SELECT category, ward, severity, status, summary, created_at
        FROM `{REPORTS_TABLE}`
        WHERE {where_clause}
        ORDER BY severity DESC, created_at DESC
        LIMIT @limit
    """
    params.append(bigquery.ScalarQueryParameter("limit", "INT64", limit))

    job = _bq.query(query, job_config=bigquery.QueryJobConfig(query_parameters=params))
    rows = list(job.result())

    if not rows:
        return "No matching reports found for that filter."

    lines = [f"{len(rows)} matching reports (most severe first):"]
    for row in rows:
        lines.append(
            f"- [{row.category}/{row.ward}] severity {row.severity}, {row.status}: "
            f"{row.summary} ({row.created_at:%Y-%m-%d})"
        )
    return "\n".join(lines)


def answer_question(question: str) -> str:
    response = _client.models.generate_content(
        model=MODEL_NAME,
        contents=question,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            tools=[search_policy, get_report_stats],
            temperature=0.3,
        ),
    )
    return response.text
