# CivicPulse backend — FastAPI on Cloud Run
FROM python:3.12-slim

WORKDIR /app

# chromadb pulls in a compiled dependency (hnswlib) that doesn't always
# have a prebuilt wheel for every platform — gcc/g++ make sure it can
# build from source if needed. Safe to trim later if your build works
# without them.
RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY scripts ./scripts

# Cloud Run sets PORT at runtime (defaults to 8080) — bind to it, not a
# hardcoded value.
ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
