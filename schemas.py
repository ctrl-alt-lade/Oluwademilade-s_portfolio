from pydantic import BaseModel, ConfigDict, Field
from typing import Literal, Optional
from datetime import datetime

# Literal, not just `str`, for category — this means FastAPI will reject
# any request with e.g. category="enginering" (typo) with a clear 422 error,
# instead of silently creating a post that then never shows up anywhere
# because no page queries for that exact string.
Category = Literal["videography", "engineering", "volleyball", "digital_art", "design"]


class PostImageBase(BaseModel):
    image_url: str = Field(max_length=500)
    caption: Optional[str] = Field(default=None, max_length=200)


class PostImageCreate(PostImageBase):
    pass


class PostImageResponse(PostImageBase):
    id: int
    sort_order: int
    model_config = ConfigDict(from_attributes=True)


class PostBase(BaseModel):
    category: Category
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1, max_length=1000)

    # Optional[str] = None means these fields can be omitted entirely from
    # a request — a Volleyball post doesn't need to send youtube_id at all.
    youtube_id: Optional[str] = Field(default=None, max_length=100)
    image_url: Optional[str] = Field(default=None, max_length=500)

    # Lab-report breakdown fields — used by Engineering posts, ignored
    # (left None) by everything else.
    objective: Optional[str] = Field(default=None, max_length=1000)
    constraints: Optional[str] = Field(default=None, max_length=1000)
    approach: Optional[str] = Field(default=None, max_length=2000)
    outcome: Optional[str] = Field(default=None, max_length=1000)


class PostCreate(PostBase):
    # default_factory=list (not default=[]) — using a mutable list as a
    # plain default is a classic Python trap, since every instance would
    # share the SAME list object. default_factory calls list() fresh each
    # time instead.
    images: list[PostImageCreate] = Field(default_factory=list)


class PostResponse(PostBase):
    # What comes BACK out of the API — includes fields the database
    # generates (id, created_at) that a client would never send in.
    id: int
    created_at: datetime
    images: list[PostImageResponse] = []

    # from_attributes lets Pydantic build this directly from a SQLAlchemy
    # Post object's attributes (post.id, post.title, ...) instead of
    # requiring a plain dict — this is what makes `return new_post` work
    # even though new_post is a SQLAlchemy model instance, not a dict.
    model_config = ConfigDict(from_attributes=True)
