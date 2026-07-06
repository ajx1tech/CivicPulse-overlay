import os
import uuid
from datetime import datetime, timezone

from dotenv import load_dotenv

load_dotenv()  # must run before the app.* imports below, since several of
# them read required env vars (GCP_PROJECT_ID, etc.) at import time

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google.cloud import firestore, storage
from pydantic import BaseModel

from app.auth import require_official
from app.bigquery_sync import insert_report_row
from app.gemini_classifier import classify_report
from app.prediction import predict_resolution_days
from app.rag_chat import answer_question
from app.schemas import DEPARTMENT_BY_CATEGORY, ReportClassification
from app.vector_store import index_policy_docs
from app.wards import assign_ward

app = FastAPI(title="CivicPulse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("ALLOWED_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    index_policy_docs()


class ChatRequest(BaseModel):
    question: str


class ChatResponse(BaseModel):
    answer: str


db = firestore.Client()
storage_client = storage.Client()
PHOTO_BUCKET = os.environ["PHOTO_BUCKET_NAME"]

MAX_PHOTO_BYTES = 8 * 1024 * 1024  # 8MB


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest, _official: dict = Depends(require_official)):
    if not payload.question.strip():
        raise HTTPException(400, "Ask a question.")
    return ChatResponse(answer=answer_question(payload.question))


@app.post("/reports", response_model=ReportClassification, response_model_by_alias=True)
async def create_report(
    description: str = Form(default=""),
    lat: float = Form(...),
    lng: float = Form(...),
    photo: UploadFile | None = File(default=None),
):
    if not description.strip() and photo is None:
        raise HTTPException(400, "Add a description or a photo.")

    image_bytes: bytes | None = None
    photo_url: str | None = None

    if photo is not None:
        image_bytes = await photo.read()
        if len(image_bytes) > MAX_PHOTO_BYTES:
            raise HTTPException(400, "Photo is too large (max 8MB).")
        photo_url = _upload_photo(image_bytes, photo.content_type)

    try:
        classification = classify_report(
            description=description,
            image_bytes=image_bytes,
            image_mime=photo.content_type if photo else None,
        )
    except Exception as exc:  # Vertex AI call failed, or returned something that didn't fit the schema
        raise HTTPException(502, "Couldn't analyze this report right now. Try again in a moment.") from exc

    report_id = str(uuid.uuid4())
    department = DEPARTMENT_BY_CATEGORY[classification.category]
    ward = assign_ward(lat, lng)
    created_at = datetime.now(timezone.utc)
    predicted_days = predict_resolution_days(
        category=classification.category.value, ward=ward, severity=classification.severity, created_at=created_at
    )

    db.collection("reports").document(report_id).set(
        {
            "id": report_id,
            "description": description,
            "photo_url": photo_url,
            "lat": lat,
            "lng": lng,
            "ward": ward,
            "category": classification.category.value,
            "severity": classification.severity,
            "department": department,
            "summary": classification.summary,
            "evidence": classification.evidence,  # not shown to citizens — feeds the officials dashboard later
            "status": "open",
            "source": "live",
            "predicted_resolution_days": predicted_days,
            "created_at": created_at,
        }
    )

    # Keep BigQuery in step with Firestore. A sync hiccup here shouldn't
    # block the citizen's confirmation — it just logs and moves on.
    insert_report_row(
        report_id=report_id,
        description=description,
        category=classification.category.value,
        severity=classification.severity,
        department=department,
        summary=classification.summary,
        evidence=classification.evidence,
        ward=ward,
        lat=lat,
        lng=lng,
        status="open",
        created_at=created_at,
        predicted_resolution_days=predicted_days,
    )

    return ReportClassification(
        id=report_id,
        category=classification.category,
        severity=classification.severity,
        department=department,
        summary=classification.summary,
        predicted_resolution_days=predicted_days,
    )


def _upload_photo(image_bytes: bytes, content_type: str | None) -> str:
    blob_name = f"reports/{uuid.uuid4()}.jpg"
    bucket = storage_client.bucket(PHOTO_BUCKET)
    blob = bucket.blob(blob_name)
    blob.upload_from_string(image_bytes, content_type=content_type or "image/jpeg")
    return f"gs://{PHOTO_BUCKET}/{blob_name}"
