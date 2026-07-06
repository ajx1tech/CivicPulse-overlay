"""
Two schemas, deliberately kept separate:
- GeminiClassification is the narrow shape we force the model's output into.
- ReportClassification is what the frontend's submitReport() actually receives.
A change to one shouldn't silently leak into the other.
"""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class Category(str, Enum):
    pothole = "pothole"
    streetlight = "streetlight"
    garbage = "garbage"
    water = "water"
    other = "other"


# Department is derived from category in code — never asked of the model.
# That's one less field an LLM could hallucinate, and it keeps downstream
# routing deterministic regardless of what the model returns.
DEPARTMENT_BY_CATEGORY: dict[Category, str] = {
    Category.pothole: "Roads & Infrastructure",
    Category.streetlight: "Street Lighting & Electrical",
    Category.garbage: "Solid Waste Management",
    Category.water: "Water Supply & Sewerage",
    Category.other: "General Administration",
}


class GeminiClassification(BaseModel):
    """The only thing we ask Gemini to decide."""

    category: Category
    severity: int = Field(ge=1, le=5)
    summary: str = Field(
        description="Plain language, shown directly to the citizen who filed the report. Under 25 words, no jargon, no department names."
    )
    evidence: str = Field(
        description="Internal note for the reviewing officer: the single detail in the photo or text that most drove the severity call. Under 15 words."
    )


class ReportClassification(BaseModel):
    """What app/main.py returns to the frontend — matches lib/reportApi.ts exactly."""

    model_config = ConfigDict(populate_by_name=True)

    id: str
    category: Category
    severity: int = Field(ge=1, le=5)
    department: str
    summary: str
    predicted_resolution_days: Optional[float] = Field(default=None, alias="predictedResolutionDays")
