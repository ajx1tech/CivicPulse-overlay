"""
Loads the trained resolution-time model and scores new reports at
classification time. If the model file doesn't exist yet (you haven't
run scripts/train_prediction_model.py), predictions are just skipped —
the app works fine without them, minus that one optional field.
"""

import os
from datetime import datetime
from typing import Optional

import joblib
import pandas as pd

_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "resolution_model.joblib")

try:
    _model = joblib.load(_MODEL_PATH)
except FileNotFoundError:
    _model = None


def predict_resolution_days(category: str, ward: str, severity: int, created_at: datetime) -> Optional[float]:
    if _model is None:
        return None
    row = pd.DataFrame(
        [
            {
                "category": category,
                "ward": ward,
                "severity": severity,
                "day_of_week": created_at.isoweekday(),
                "month": created_at.month,
            }
        ]
    )
    prediction = _model.predict(row)[0]
    return round(max(prediction, 0.5), 1)
