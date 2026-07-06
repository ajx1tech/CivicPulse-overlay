"""
Chroma-backed semantic search over the municipal policy/SLA corpus.

Uses an in-memory Chroma client, rebuilt from app/policy_docs.py at
FastAPI startup — not a persistent store. Cloud Run instances are
stateless and ephemeral, and the corpus is tiny (a handful of short
documents), so re-embedding at every cold start costs a few cheap
embedding calls and sidesteps persistence entirely. Swap for Vertex AI
Search or a persistent Chroma volume if the corpus grows large enough
for that trade-off to flip.
"""

import os

import chromadb
from google import genai
from google.genai import types

from app.policy_docs import POLICY_DOCS

PROJECT_ID = os.environ["GCP_PROJECT_ID"]
LOCATION = os.environ.get("GCP_LOCATION", "us-central1")
EMBEDDING_MODEL = "gemini-embedding-001"

_genai_client = genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION)
_chroma = chromadb.Client()  # in-memory
_collection = _chroma.get_or_create_collection("policy_docs")


def _embed(texts: list[str], task_type: str) -> list[list[float]]:
    response = _genai_client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=texts,
        config=types.EmbedContentConfig(task_type=task_type),
    )
    return [e.values for e in response.embeddings]


def index_policy_docs() -> None:
    """Run at startup (see main.py) to build the index from scratch."""
    ids = [doc["doc_id"] for doc in POLICY_DOCS]
    texts = [doc["body"] for doc in POLICY_DOCS]
    embeddings = _embed(texts, task_type="RETRIEVAL_DOCUMENT")
    _collection.upsert(
        ids=ids,
        embeddings=embeddings,
        documents=texts,
        metadatas=[{"title": d["title"], "department": d["department"]} for d in POLICY_DOCS],
    )
    print(f"Indexed {len(ids)} policy documents.")


def search_policy_docs(query: str, top_k: int = 3) -> list[dict]:
    [query_embedding] = _embed([query], task_type="RETRIEVAL_QUERY")
    results = _collection.query(query_embeddings=[query_embedding], n_results=top_k)
    matches = []
    for doc, meta in zip(results["documents"][0], results["metadatas"][0]):
        matches.append({"title": meta["title"], "department": meta["department"], "body": doc})
    return matches
