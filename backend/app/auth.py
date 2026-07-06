"""
Verifies the Firebase ID token sent by the officials dashboard, so /chat
(and any future admin endpoints) require a signed-in official rather
than being open to anyone who finds the URL.
"""

from fastapi import Header, HTTPException
from firebase_admin import auth as firebase_auth
from firebase_admin import initialize_app

try:
    initialize_app()
except ValueError:
    pass  # already initialized — happens under --reload


def require_official(authorization: str = Header(default="")) -> dict:
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in to use this.")
    token = authorization.removeprefix("Bearer ")
    try:
        return firebase_auth.verify_id_token(token)
    except Exception as exc:
        raise HTTPException(401, "Your session has expired — sign in again.") from exc
