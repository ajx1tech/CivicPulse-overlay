# CivicPulse

An AI-powered decision intelligence platform for civic issue reporting — built for the "AI for Better Living and Smarter Communities" hackathon track.

A citizen reports a problem (pothole, streetlight, garbage, water leak) with a photo and a pin on the map. Gemini classifies it — category, severity, routing — in real time. City officials get a live control room: a map, trend charts, a predicted-resolution-time model, and a natural-language chat that can answer both "what are the top issues in ward-3 this month?" (a BigQuery query) and "what's the SLA for a water leak?" (a policy-grounded RAG answer) — from the same chat box.

> **Status:** core pipeline implemented — citizen submission, Gemini classification, Firestore + BigQuery dual-write, RAG chat, resolution-time prediction, and the officials dashboard are all built. See `SETUP.md`, `DASHBOARD_SETUP.md`, and `backend/SCHEMA.md` for the pieces, and the deployment guide for shipping it.

---

## Architecture

```
Citizen app (Next.js)
        │  text + photo + pin
        ▼
AI ingestion (FastAPI + Gemini 2.5 Pro via Vertex AI)
        │  structured classification (controlled generation)
        ▼
Data layer (Firestore — live app state · BigQuery — analytics warehouse)
        │
        ▼
Insight engine (RAG chat: Chroma + BigQuery tool-calling · scikit-learn prediction)
        │
        ▼
Officials dashboard (Next.js — map, charts, chat, Firebase-authenticated)
```

Everything above runs as two Cloud Run services (frontend, backend), backed by Firestore, BigQuery, and Cloud Storage.

## Repository structure

```
CivicPulse/
├── README.md
├── firebase.json / .firebaserc        # Firestore rules + indexes deploy config
├── firestore.rules
├── firestore.indexes.json
│
├── frontend/
│   ├── Dockerfile
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css            # Tailwind v4 theme tokens
│   │   │   ├── report/page.tsx        # citizen submission page
│   │   │   └── dashboard/page.tsx     # officials control room
│   │   ├── components/
│   │   │   ├── report/                # LocationPicker, IssueStamp
│   │   │   └── dashboard/             # map, charts, table, chat, auth gate
│   │   └── lib/                       # Firebase client, hooks, API clients
│   └── package.json
│
└── backend/
    ├── Dockerfile
    ├── requirements.txt
    ├── .env.example
    ├── bigquery_schema.sql
    ├── SCHEMA.md                      # Firestore + BigQuery design notes
    ├── app/
    │   ├── main.py                    # FastAPI entrypoint + all routes
    │   ├── schemas.py                 # Pydantic models
    │   ├── gemini_classifier.py       # Gemini 2.5 Pro classification
    │   ├── vector_store.py            # Chroma-backed policy search
    │   ├── rag_chat.py                # hybrid RAG: policy search + BigQuery tool
    │   ├── policy_docs.py             # municipal SLA/escalation corpus
    │   ├── prediction.py              # resolution-time model scoring
    │   ├── bigquery_sync.py           # Firestore → BigQuery dual-write
    │   ├── wards.py                   # ward reference data + assignment
    │   ├── auth.py                    # Firebase ID token verification
    │   └── models/                    # trained .joblib lands here after training
    └── scripts/
        ├── seed_wards.py
        ├── generate_synthetic_reports.py
        └── train_prediction_model.py
```

**Note on `routers/` and the top-level `models/`:** the original scaffold split routes and Pydantic models into their own folders. With one FastAPI app this small, that split added indirection without benefit, so everything lives in `app/` instead — `routers/` and the top-level `models/` are unused. Feel free to delete them, or leave them for a future refactor.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | Next.js (App Router, `src/`), TypeScript, Tailwind v4, Recharts, `@react-google-maps/api`, Firebase (Auth + client SDK) |
| Backend | FastAPI, Gemini 2.5 Pro via Vertex AI (`google-genai`), Firestore, BigQuery (+ BigQuery ML stretch goal), Cloud Storage, Chroma, scikit-learn, Firebase Admin |
| Deployment | Cloud Run (frontend + backend), Firebase Hosting (alternative for frontend) |

## Getting started

See, in order: `SETUP.md` (citizen page), `SCHEMA.md` (data model), `DASHBOARD_SETUP.md` (dashboard + auth), and the deployment guide for the full path to a live Cloud Run URL.

## Security notes

- `.gitignore` ignores `*.json` (service account keys), `.env*`, `venv/`, `node_modules/`.
- The frontend never writes to Firestore directly — all writes go through the backend, which is the only thing holding GCP credentials. Firestore reads (`reports`, `wards`) are public for transparency; `/chat` requires a signed-in official's Firebase ID token.
- Prefer attaching a service account directly to each Cloud Run service over shipping a downloaded JSON key inside a container image.
