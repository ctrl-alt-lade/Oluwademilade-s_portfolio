import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

# Locally, this reads variables out of a .env file (which you'll create and
# NEVER commit to git — it holds your real Supabase password).
# On Render/Vercel in production, you set these same variable names directly
# in the host's dashboard, so load_dotenv() just quietly does nothing there —
# no code changes needed between dev and production.
load_dotenv()

DATABASE_URL = os.environ["DATABASE_URL"]

# The "engine" is SQLAlchemy's connection manager — it doesn't open a
# connection immediately, it just knows *how* to when asked.
engine = create_engine(DATABASE_URL)

# Each request gets its own short-lived Session (a workspace for queries),
# created from this factory. autocommit/autoflush are off so nothing writes
# to the DB until we explicitly call .commit() — keeps writes intentional.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base is the parent class every table model (see models.py) inherits from.
# SQLAlchemy uses it to track "these are all my tables" under the hood.
Base = declarative_base()


def get_db():
    """
    FastAPI dependency: injected into any route that needs DB access via
    `db: Session = Depends(get_db)`. Opens a session, hands it to the route,
    and guarantees it's closed afterward (even if the route raises an error) —
    the try/finally is what makes that guarantee.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
