-- CivicPulse analytics warehouse.
-- Run with: bq query --use_legacy_sql=false < bigquery_schema.sql
-- (or paste into the BigQuery console). Already set to civicpulse-hackathon —
-- change every occurrence below if you rename the project.

CREATE SCHEMA IF NOT EXISTS `civicpulse-hackathon-501506.civicpulse`
OPTIONS (location = 'US'); -- match whatever region your other services use

-- Mirrors Firestore's `reports` collection, one row per report.
-- Partitioned by day and clustered by ward+category since nearly every
-- dashboard and training query filters on both.
CREATE TABLE IF NOT EXISTS `civicpulse-hackathon-501506.civicpulse.reports` (
  report_id                 STRING    NOT NULL,
  description                STRING,
  category                   STRING    NOT NULL,  -- pothole | streetlight | garbage | water | other
  severity                   INT64     NOT NULL,  -- 1-5
  department                 STRING    NOT NULL,
  summary                     STRING,
  evidence                    STRING,
  ward                        STRING,
  lat                          FLOAT64,
  lng                          FLOAT64,
  status                       STRING    NOT NULL, -- open | in_progress | resolved
  source                       STRING    NOT NULL, -- live | synthetic
  created_at                   TIMESTAMP NOT NULL,
  resolved_at                  TIMESTAMP,
  resolution_days              FLOAT64,            -- NULL until resolved
  predicted_resolution_days    FLOAT64,
  escalation_risk               FLOAT64             -- 0-1, filled in once the prediction model exists
)
PARTITION BY DATE(created_at)
CLUSTER BY ward, category;

-- Reference table for ward metadata + centroid, used for nearest-ward
-- assignment at ingestion time. Swap for real polygons (GEOGRAPHY type +
-- ST_CONTAINS) if you have actual ward boundary GeoJSON for your city.
CREATE TABLE IF NOT EXISTS `civicpulse-hackathon-501506.civicpulse.wards` (
  ward_id     STRING  NOT NULL,
  name        STRING  NOT NULL,
  center_lat  FLOAT64 NOT NULL,
  center_lng  FLOAT64 NOT NULL
);

-- Small grounding corpus for the RAG chat: municipal SLA / escalation
-- policy text. BigQuery is the source of truth; this gets embedded
-- separately into Chroma as the serving vector index.
CREATE TABLE IF NOT EXISTS `civicpulse-hackathon-501506.civicpulse.policy_docs` (
  doc_id           STRING NOT NULL,
  department        STRING,
  title              STRING,
  body                STRING NOT NULL,
  effective_date      DATE
);

-- Pre-aggregated daily counts so dashboard charts aren't rescanning raw
-- rows on every page load.
CREATE MATERIALIZED VIEW IF NOT EXISTS `civicpulse-hackathon-501506.civicpulse.daily_category_counts` AS
SELECT
  DATE(created_at) AS day,
  ward,
  category,
  COUNT(*) AS report_count,
  AVG(severity) AS avg_severity,
  COUNTIF(status = 'resolved') AS resolved_count
FROM `civicpulse-hackathon-501506.civicpulse.reports`
GROUP BY day, ward, category;

-- Prediction model — a later step, not run yet. Train once you have
-- enough resolved reports (synthetic + live) to learn from:
--
-- CREATE OR REPLACE MODEL `civicpulse-hackathon.civicpulse.resolution_time_model`
-- OPTIONS(model_type = 'linear_reg', input_label_cols = ['resolution_days']) AS
-- SELECT
--   category,
--   ward,
--   severity,
--   EXTRACT(DAYOFWEEK FROM created_at) AS day_of_week,
--   resolution_days
-- FROM `civicpulse-hackathon.civicpulse.reports`
-- WHERE resolution_days IS NOT NULL;
