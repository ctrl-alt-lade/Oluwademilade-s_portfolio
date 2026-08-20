from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Post(Base):
    """
    One table serves Videography, Engineering, Volleyball, and Digital Art.
    `category` is what each page route filters on to show only its own posts.

    The four "report" fields (objective/constraints/approach/outcome) are
    only meaningfully used by Engineering posts right now, but they're
    nullable rather than a separate table — same pattern as youtube_id and
    image_url already being optional per-category. Nothing stops another
    category from using them later if you want a similar breakdown there.
    """
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)

    # index=True here because every page query filters WHERE category = X —
    # an index makes that lookup fast even once there are a lot of rows.
    category = Column(String(20), nullable=False, index=True)

    title = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)

    youtube_id = Column(String(100), nullable=True)   # videography posts
    image_url = Column(String(500), nullable=True)    # digital_art posts (single hero image)

    # Lab-report style breakdown fields — engineering posts use these,
    # everything else just leaves them NULL.
    objective = Column(Text, nullable=True)
    constraints = Column(Text, nullable=True)
    approach = Column(Text, nullable=True)
    outcome = Column(Text, nullable=True)

    # server_default=func.now() means the DATABASE stamps the timestamp,
    # not Python — so it's correct even if two servers have clock drift.
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # One post can have MANY gallery images (schematics, CAD renders, build
    # photos) — that's what this relationship represents. cascade="all,
    # delete-orphan" means: if a Post is deleted, its PostImage rows are
    # automatically deleted too, instead of being left behind as orphans
    # pointing at a post_id that no longer exists.
    images = relationship(
        "PostImage", back_populates="post", cascade="all, delete-orphan"
    )


class PostImage(Base):
    """
    One row = one image belonging to one post. A post can have zero, one,
    or many of these — that's what makes this "one-to-many" rather than
    just adding more columns to Post directly.
    """
    __tablename__ = "post_images"

    id = Column(Integer, primary_key=True, index=True)

    # ForeignKey ties each image to exactly one post. index=True speeds up
    # "get all images for post X" — the query every detail page runs.
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=False, index=True)

    image_url = Column(String(500), nullable=False)
    caption = Column(String(200), nullable=True)  # e.g. "Wiring schematic", "Final build"

    # sort_order lets you control display order (schematic before final
    # photo, etc.) without relying on database insertion order, which
    # isn't guaranteed to stay stable.
    sort_order = Column(Integer, nullable=False, default=0)

    post = relationship("Post", back_populates="images")


