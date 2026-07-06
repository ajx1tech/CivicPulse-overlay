"""
Gemini-based classification of citizen civic reports, via the Gemini API
on Vertex AI.

Uses controlled generation (response_schema) so the model can only return
JSON matching GeminiClassification — no "please respond only in JSON"
prompt-begging, no regex parsing of free text, no risk of a stray
markdown fence breaking the pipeline.
"""

import os

from google import genai
from google.genai import types

from app.schemas import GeminiClassification

PROJECT_ID = os.environ["GCP_PROJECT_ID"]
# Check current Vertex AI regional availability for gemini-2.5-pro before
# deploying — us-central1 is the safest default; swap if your project is
# pinned to a different region (e.g. asia-southeast1 for lower latency
# from India).
LOCATION = os.environ.get("GCP_LOCATION", "us-central1")
MODEL_NAME = "gemini-2.5-pro"

_client = genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION)

SYSTEM_INSTRUCTION = """
You are a triage assistant for a city government's civic-issue intake
system. Citizens submit a short text description and, optionally, a photo
of a problem: potholes, broken streetlights, uncollected garbage, water
leaks or supply issues, or anything else affecting public infrastructure.

Score severity using this rubric — do not deviate from it:
1 = cosmetic or very minor inconvenience, no real urgency
2 = mild issue, fits the normal queue
3 = standard civic hazard, handle within the routine SLA
4 = safety risk — prioritize ahead of the routine queue
5 = immediate danger to life, health, or property — treat as an emergency

Rules:
- If a photo is provided and it conflicts with the text, trust the photo.
- Never hedge or ask for more information — always commit to a single
  best classification from whatever information you're given, even if
  it's sparse.
- "summary" is shown directly to the citizen who filed the report: plain
  language, no jargon, no department names, under 25 words.
- "evidence" is an internal note for the city officer reviewing the
  report: name the one detail (in the photo or text) that most drove
  your severity call, under 15 words.
- Do not invent facts that are not visible in the photo or stated in the
  text.
"""


def _build_contents(description: str, image_bytes: bytes | None, image_mime: str | None) -> list[types.Content]:
    parts: list[types.Part] = []
    if image_bytes:
        parts.append(types.Part.from_bytes(data=image_bytes, mime_type=image_mime or "image/jpeg"))
    text = description.strip() or "(No description provided — classify from the photo alone.)"
    parts.append(types.Part.from_text(text=f"Citizen's report text: {text}"))
    return [types.Content(role="user", parts=parts)]


def classify_report(
    description: str,
    image_bytes: bytes | None = None,
    image_mime: str | None = None,
) -> GeminiClassification:
    response = _client.models.generate_content(
        model=MODEL_NAME,
        contents=_build_contents(description, image_bytes, image_mime),
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            response_schema=GeminiClassification,
            # Low temperature: this is a triage classifier, not a creative
            # task — consistency across similar reports matters more than
            # variety.
            temperature=0.2,
            max_output_tokens=300,
        ),
    )
    return GeminiClassification.model_validate_json(response.text)
