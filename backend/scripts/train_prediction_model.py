"""
Trains a scikit-learn model predicting resolution_days from report
features, using resolved reports (synthetic + live) already sitting in
BigQuery. Run after scripts/generate_synthetic_reports.py has seeded
enough historical data:

    python scripts/train_prediction_model.py
"""

import os

import joblib
from dotenv import load_dotenv

load_dotenv()

from google.cloud import bigquery  # noqa: E402
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

PROJECT_ID = os.environ["GCP_PROJECT_ID"]
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "app", "models", "resolution_model.joblib")

QUERY = f"""
    SELECT
      category,
      ward,
      severity,
      EXTRACT(DAYOFWEEK FROM created_at) AS day_of_week,
      EXTRACT(MONTH FROM created_at) AS month,
      resolution_days
    FROM `{PROJECT_ID}.civicpulse.reports`
    WHERE resolution_days IS NOT NULL
"""


def main() -> None:
    df = bigquery.Client().query(QUERY).to_dataframe()
    print(f"Training on {len(df)} resolved reports.")
    if len(df) < 50:
        raise SystemExit("Fewer than 50 resolved reports — run scripts/generate_synthetic_reports.py first.")

    X = df[["category", "ward", "severity", "day_of_week", "month"]]
    y = df["resolution_days"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    pipeline = Pipeline(
        steps=[
            (
                "encode",
                ColumnTransformer(
                    transformers=[("categorical", OneHotEncoder(handle_unknown="ignore"), ["category", "ward"])],
                    remainder="passthrough",
                ),
            ),
            ("model", GradientBoostingRegressor(random_state=42)),
        ]
    )
    pipeline.fit(X_train, y_train)

    mae = mean_absolute_error(y_test, pipeline.predict(X_test))
    print(f"Validation MAE: {mae:.2f} days")

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    print(f"Saved model to {MODEL_PATH}")


if __name__ == "__main__":
    main()
