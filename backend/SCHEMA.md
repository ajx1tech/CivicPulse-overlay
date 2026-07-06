# CivicPulse data model

Two stores, two jobs:
- **Firestore** — the live app's operational data. Powers the citizen submission flow and a real-time officials dashboard (via `onSnapshot` listeners, no polling).
- **BigQuery** — the analytics warehouse. Powers trend charts, the prediction model's training data, and (separately) the RAG chat's grounding corpus.

A report is written to both at once, from the backend, in the same request. Neither store is ever written to directly by the frontend — more on why below.

## Firestore

### `reports/{reportId}` — flat collection, one document per report
| field | type | notes |
|---|---|---|
| `id` | string | same as the document ID |
| `description` | string | citizen's raw text |
| `photo_url` | string \| null | `gs://` path |
| `lat`, `lng` | number | |
| `ward` | string | ward ID, assigned server-side from lat/lng — see `app/wards.py` |
| `category` | string | `pothole` \| `streetlight` \| `garbage` \| `water` \| `other` |
| `severity` | number | 1–5, from Gemini |
| `department` | string | derived from category, never from the model |
| `summary` | string | citizen-facing |
| `evidence` | string | officer-facing only — the dashboard shows this, the citizen stamp does not |
| `status` | string | `open` \| `in_progress` \| `resolved` |
| `source` | string | `live` \| `synthetic` — lets you tell seeded demo data from real submissions at a glance |
| `predicted_resolution_days` | number \| null | filled in once the prediction model exists |
| `escalation_risk` | number \| null | same |
| `created_at` | timestamp | |
| `resolved_at` | timestamp \| null | |

**Why flat, not nested under wards:** the dashboard needs city-wide queries (a trend chart across all wards) just as often as ward-scoped ones. Nesting reports under `wards/{wardId}/reports` would turn every city-wide query into a collection-group query for no real benefit — a `ward` field plus composite indexes gets you both access patterns from one collection.

### `reports/{reportId}/events/{eventId}` — subcollection, status history
`status`, `changed_at`, `changed_by` (official's uid or `"system"`), `note?`. This is what eventually trains "actual resolution time" — the gap between the `open` and `resolved` events — and gives you an audit trail for the dashboard.

### `wards/{wardId}`
`name`, `center_lat`, `center_lng`. Static reference data, seeded once (see `scripts/seed_wards.py`).

### `officials/{uid}`
Doc ID matches the Firebase Auth UID. `name`, `email`, `department`, `role`.

### Why the frontend never writes to Firestore directly
Two reasons. First, Gemini classification has to happen before a report is "real" — there's no client-side equivalent step, so the write has to originate server-side anyway. Second, if a client could write `severity` or `category` directly, nothing would stop a malicious or buggy client from marking a real hazard as low-severity. `firestore.rules` (included) enforces `allow write: if false` on `reports` — all writes happen through the backend's Admin SDK, which bypasses rules entirely, so this only blocks *direct* client writes, which you never want.

Reads are public (`allow read: if true`) on `reports` and `wards` — a citizen-facing public issue map is good for the "citizen engagement" angle of the problem statement. `officials/{uid}` is locked to the signed-in user reading their own doc only.

## BigQuery

Dataset: `civicpulse`. See `bigquery_schema.sql` for the full DDL. Highlights:

- **`reports`** mirrors Firestore, partitioned by `DATE(created_at)` and clustered by `(ward, category)` — because almost every dashboard query and every training query filters on both.
- **`wards`** — same reference data as Firestore's `wards` collection, seeded together.
- **`policy_docs`** — a small municipal SLA/escalation-policy text corpus. BigQuery is the source of truth for this text; it gets embedded separately into Chroma for the RAG chat to retrieve from. Keeping the raw text in BigQuery (rather than only in the vector store) means you can audit or edit policy text with SQL, and re-embed from a single source if the policy changes.
- **`daily_category_counts`** — a materialized view pre-aggregating counts/severity/resolution by day, ward, and category, so dashboard charts aren't scanning raw rows on every page load.
- **`resolution_time_model`** — left as a commented-out `CREATE MODEL` statement. Don't run it until you have enough resolved reports (synthetic + live) to train on — that's the next step, not this one.

### How data gets from Firestore into BigQuery
Dual-write from the backend (`app/bigquery_sync.py`, called right after the Firestore write in `main.py`). This is the pragmatic choice for a 48-hour build — one code path, no extra infrastructure. If you want a more "real" ingestion pipeline for the architecture slide, the **Firestore-to-BigQuery Firebase Extension** does this automatically via a Cloud Function trigger, no code — worth switching to later if you have time, but not worth the setup cost right now.

### Ward assignment
`app/wards.py` assigns each report to its nearest ward centroid (haversine distance) — good enough for a demo. If your city's actual ward boundaries are available as GeoJSON (many Indian municipal open-data portals publish this), the accurate version is: load boundaries as BigQuery `GEOGRAPHY` and Firestore-side use a point-in-polygon check instead of nearest-centroid.
