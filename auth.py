import os
import secrets
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials

# HTTPBasic is the simplest form of web auth: the browser pops its own
# native username/password prompt (no custom login page needed), then sends
# those credentials on every request to a protected route. We only check
# the password — username can be anything, since there's only one admin (you).
security = HTTPBasic()

ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]


def require_admin(credentials: HTTPBasicCredentials = Depends(security)):
    """
    FastAPI dependency: add `_: bool = Depends(require_admin)` to any route
    that should be locked down. FastAPI runs this BEFORE the route's own
    code — if it raises, the route body never executes at all.

    secrets.compare_digest (instead of a plain ==) takes the same amount of
    time to run whether the password is right or wrong. A plain string
    comparison exits early on the first mismatched character, which in
    theory lets an attacker guess a password one character at a time by
    measuring response speed. compare_digest closes that door.
    """
    is_correct = secrets.compare_digest(credentials.password, ADMIN_PASSWORD)
    if not is_correct:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password",
            # This header is what makes the browser's native login popup appear.
            headers={"WWW-Authenticate": "Basic"},
        )
    return True
