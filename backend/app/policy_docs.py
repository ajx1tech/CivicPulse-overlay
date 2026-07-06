"""
A small, synthetic municipal SLA / escalation-policy corpus — the RAG
chat's grounding source for "what should we do about X" questions.
This is the source list that gets embedded into Chroma at startup.
"""

POLICY_DOCS: list[dict] = [
    {
        "doc_id": "policy-roads-01",
        "department": "Roads & Infrastructure",
        "title": "Pothole repair SLA",
        "body": (
            "Potholes rated severity 1-2 must be patched within 15 working days. "
            "Severity 3 potholes on arterial roads must be patched within 5 working "
            "days. Severity 4-5 potholes, posing a fall or accident risk, especially "
            "near schools or on high-speed roads, must be barricaded within 24 hours "
            "and repaired within 3 working days."
        ),
    },
    {
        "doc_id": "policy-streetlight-01",
        "department": "Street Lighting & Electrical",
        "title": "Streetlight outage SLA",
        "body": (
            "A single outage is repaired within 10 working days. Three or more "
            "outages within 200 metres of each other are treated as a cluster fault "
            "and escalated to the electrical maintenance team within 48 hours. Any "
            "outage reported near a hospital, school, or transit stop is treated as "
            "severity 4 minimum regardless of the citizen's own description."
        ),
    },
    {
        "doc_id": "policy-waste-01",
        "department": "Solid Waste Management",
        "title": "Missed collection and overflow SLA",
        "body": (
            "A missed household collection is rescheduled within 24 hours. Public "
            "bin overflow is cleared within 48 hours. Any report mentioning medical, "
            "hazardous, or biomedical waste is escalated immediately to the "
            "hazardous-materials contractor, bypassing the normal queue entirely."
        ),
    },
    {
        "doc_id": "policy-water-01",
        "department": "Water Supply & Sewerage",
        "title": "Leak and supply-interruption SLA",
        "body": (
            "Minor leaks (dripping, slow seepage) are repaired within 7 working "
            "days. Leaks causing visible road flooding or property damage are "
            "severity 4 and dispatched within 24 hours. Any report of contaminated "
            "or discoloured drinking water is treated as severity 5 and triggers an "
            "immediate water-quality inspection, regardless of reported volume."
        ),
    },
    {
        "doc_id": "policy-escalation-01",
        "department": "General Administration",
        "title": "Cross-department escalation rule",
        "body": (
            "Any report left in 'open' status for more than double its category's "
            "standard SLA window is automatically escalated to the department head "
            "and flagged on the officials dashboard, regardless of its original "
            "severity rating."
        ),
    },
    {
        "doc_id": "policy-escalation-02",
        "department": "General Administration",
        "title": "Repeat-location escalation rule",
        "body": (
            "If three or more reports of the same category are filed within 100 "
            "metres of each other in a 30-day window, they are merged into a single "
            "escalated case and prioritized above individually-filed reports of the "
            "same severity, since repeat reports usually indicate an underlying "
            "infrastructure fault rather than an isolated issue."
        ),
    },
    {
        "doc_id": "policy-safety-01",
        "department": "General Administration",
        "title": "Safety-risk override",
        "body": (
            "Any report, regardless of category, that mentions exposed wiring, "
            "structural collapse, an open manhole, or a similar immediate hazard to "
            "pedestrians or vehicles is treated as severity 5 and dispatched to the "
            "relevant department within 2 hours, overriding the standard queue "
            "entirely."
        ),
    },
]
