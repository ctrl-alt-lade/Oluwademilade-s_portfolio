from fastapi import FastAPI, Request, HTTPException, status, Depends, Form
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Post, PostImage
from schemas import PostCreate, PostResponse
from auth import require_admin

# --- App setup -------------------------------------------------------------
app = FastAPI()
templates = Jinja2Templates(directory="templates")
app.mount("/static", StaticFiles(directory="static"), name="static")

# Creates the `posts` table in the database if it doesn't already exist.
# This runs once, at startup. It's the quick-and-simple way to get a table
# into existence for a project this size — a "real" production app would
# use a migration tool (Alembic) instead, so future schema changes are
# tracked and reversible, but that's more setup than we need right now.
Base.metadata.create_all(bind=engine)

# --- Site-wide data that ISN'T post content ----------------------------------
# Services, socials, and contact info aren't things you'll be adding new
# entries of via the admin form the way posts are — they change rarely and
# by hand — so they stay as plain Python data for now rather than DB rows.

services: list[dict] = [
    {
        "name": "Starter Edit",
        "details": "Up to 10-min video, colour correction, audio cleanup, pacing, 2-day turnaround.",
        "ideal_for": "New YouTubers",
    },
    {
        "name": "Creator Partner",
        "details": "Up to 30-min video, full colour grade, sound design, custom intro/outro, thumbnail, retainer available.",
        "ideal_for": "1K–50K creators scaling content",
    },
    {
        "name": "Brand Story",
        "details": "60–90s brand film, script consultation, full post-production, 2 revision rounds.",
        "ideal_for": "Local brands with a story",
    },
    {
        "name": "Content Bundle",
        "details": "4 short-form edits/month + 1 long-form, consistent aesthetic, monthly strategy check-in.",
        "ideal_for": "Brands building a content machine",
    },
]

socials: list[dict] = [
    {"platform": "Instagram", "url": "https://instagram.com/dmlmedia01"},
    {"platform": "YouTube", "url": "https://youtube.com/@dmlmedia01"},
    {"platform": "TikTok", "url": "https://tiktok.com/@dmlmedia01"},
    {"platform": "Twitter/X", "url": "https://x.com/dmlmedia01"},
]

contact: dict = {
    "email": "dmlmedia08@gmail.com",  # PLACEHOLDER — add real email
    "whatsapp_url": "https://wa.me/2347045375358",
}

identity_pillars: list[dict] = [
    {
        "id": "craft",
        "title": "The Craft",
        "category": "Videography",
        "url": "/work",
        "description": "Behind-the-scenes editing, client work, and the quiet discipline of making things feel right.",
        "back_text": "Editing, pacing, sound, and visual rhythm all come together in the final cut.",
        "icon_3d": "/static/3d-icons/4.png",
    },
    {
        "id": "engineering",
        "title": "The Engineer's Journey",
        "category": "Engineering",
        "url": "/engineering",
        "description": "Day-in-life reflections, lab projects, and how engineering improves creativity.",
        "back_text": "Precision and experimentation help shape a more thoughtful creative process.",
        "icon_3d": "/static/3d-icons/3.png",
    },
    {
        "id": "art_and_design",
        "title": "Digital Art Showcase",
        "category": "Art & Design",
        "url": "/art-and-design",
        "description": "Timelapses, process work, and visual experiments that reveal the making.",
        "back_text": "Every frame carries process, mood, and the energy of exploration.",
        "icon_3d": "/static/3d-icons/1.png",
    },
    {
        "id": "athlete",
        "title": "The Athlete",
        "category": "Volleyball",
        "url": "/volleyball",
        "description": "Volleyball, movement, and cross-pillar storytelling built from discipline and presence.",
        "back_text": "Sport brings rhythm, timing, and a deeper sense of motion to the work.",
        "icon_3d": "/static/3d-icons/2.png",
    },
]


# --- Small helper used by several routes below --------------------------------
def get_posts_by_category(db: Session, category: str) -> list[Post]:
    """
    Every page (Videography, Engineering, Volleyball, Digital Art) needs the
    same query, just with a different category string — pulling it into one
    function means fixing a bug or changing the sort order happens in one
    place, not four.
    """
    return (
        db.query(Post)
        .filter(Post.category == category)
        .order_by(Post.created_at.desc())  # newest posts first
        .all()
    )


# Sample fallback pool for the 3D home sphere when there are fewer than 6 real posts
FALLBACK_SPHERE_ITEMS = [
    {
        "title": "Visual Identity Study",
        "category": "design",
        "category_label": "Design",
        "image_url": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
        "description": "Minimalist graphic composition exploring typography and spatial balance.",
    },
    {
        "title": "Chromatic Dimension",
        "category": "digital_art",
        "category_label": "Digital Art",
        "image_url": "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=80",
        "description": "Fluid gradient study capturing motion through light and digital sculpture.",
    },
    {
        "title": "Brand System Concept",
        "category": "design",
        "category_label": "Design",
        "image_url": "https://images.unsplash.com/photo-1600132806370-bf17e65e942f?w=800&auto=format&fit=crop&q=80",
        "description": "Grid-based visual identity concept for community youth creative lab.",
    },
    {
        "title": "Cybernetic Kinetic Form",
        "category": "digital_art",
        "category_label": "Digital Art",
        "image_url": "https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=800&auto=format&fit=crop&q=80",
        "description": "Generative mesh modeling with mechanical tension and fluid contours.",
    },
    {
        "title": "Editorial Typography",
        "category": "design",
        "category_label": "Design",
        "image_url": "https://images.unsplash.com/photo-1558655146-d09347e92766?w=800&auto=format&fit=crop&q=80",
        "description": "Experimental editorial book layout with custom glyphs and strict margins.",
    },
    {
        "title": "Spectral Bloom",
        "category": "digital_art",
        "category_label": "Digital Art",
        "image_url": "https://images.unsplash.com/photo-1633167606207-d840b5070fc2?w=800&auto=format&fit=crop&q=80",
        "description": "3D volumetric light experiment exploring refraction in dark space.",
    },
]

MIN_SPHERE_ITEMS = 6


def get_sphere_gallery_items(db: Session) -> list[dict]:
    """
    Prioritizes real Art & Design posts from the database first.
    If there are fewer than MIN_SPHERE_ITEMS, tops up only the remaining slots
    with placeholders. As real posts are published, they automatically displace
    placeholders without needing redeployment.
    """
    real_posts = (
        db.query(Post)
        .filter(Post.category.in_(["digital_art", "design"]))
        .order_by(Post.created_at.desc())
        .all()
    )

    items = []
    for post in real_posts:
        thumb = post.image_url
        if not thumb and post.youtube_id:
            thumb = f"https://img.youtube.com/vi/{post.youtube_id}/hqdefault.jpg"
        items.append({
            "title": post.title,
            "category": post.category,
            "category_label": "Digital Art" if post.category == "digital_art" else "Design",
            "image_url": thumb,
            "description": post.description,
            "is_real": True,
        })

    needed = max(0, MIN_SPHERE_ITEMS - len(items))
    if needed > 0:
        for fb in FALLBACK_SPHERE_ITEMS[:needed]:
            items.append({**fb, "is_real": False})

    return items


# --- Public page routes -------------------------------------------------------
@app.get("/", include_in_schema=False)
def home(request: Request, db: Session = Depends(get_db)):
    # Home teases videography posts and the interactive Art & Design sphere
    featured = get_posts_by_category(db, "videography")[:3]
    sphere_items = get_sphere_gallery_items(db)
    return templates.TemplateResponse(
        request,
        "home.html",
        {
            "title": "Home",
            "projects": featured,
            "sphere_items": sphere_items,
            "pillars": identity_pillars,
            "socials": socials,
        },
    )


@app.get("/work", include_in_schema=False)
def work(request: Request, db: Session = Depends(get_db)):
    videography_posts = get_posts_by_category(db, "videography")
    return templates.TemplateResponse(
        request,
        "work.html",
        {"title": "Work", "projects": videography_posts, "services": services, "socials": socials},
    )


@app.get("/engineering", include_in_schema=False)
def engineering(request: Request, db: Session = Depends(get_db)):
    posts = get_posts_by_category(db, "engineering")
    return templates.TemplateResponse(
        request, "engineering.html", {"title": "Engineering", "posts": posts, "socials": socials}
    )


@app.get("/engineering/{post_id}", include_in_schema=False)
def engineering_detail(post_id: int, request: Request, db: Session = Depends(get_db)):
    post = db.get(Post, post_id)
    # If someone hits a bad/old ID, raise a 404 rather than letting the
    # template crash trying to render a None post — this gets caught by
    # your existing http_exception_handler and shows the proper 404 page.
    if post is None or post.category != "engineering":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return templates.TemplateResponse(
        request, "engineering_detail.html", {"title": "DML", "post": post, "socials": socials}
    )


@app.get("/volleyball", include_in_schema=False)
def volleyball(request: Request, db: Session = Depends(get_db)):
    posts = get_posts_by_category(db, "volleyball")
    return templates.TemplateResponse(
        request, "volleyball.html", {"title": "Volleyball", "posts": posts, "socials": socials}
    )


@app.get("/art-and-design", include_in_schema=False)
def art_and_design(request: Request, db: Session = Depends(get_db)):
    posts = (
        db.query(Post)
        .filter(Post.category.in_(["digital_art", "design"]))
        .order_by(Post.created_at.desc())
        .all()
    )
    return templates.TemplateResponse(
        request, "art_and_design.html", {"title": "Art & Design", "posts": posts, "socials": socials}
    )


@app.get("/digital-art", include_in_schema=False)
def digital_art_redirect():
    return RedirectResponse(url="/art-and-design", status_code=status.HTTP_301_MOVED_PERMANENTLY)


brand_video_id: str = "qxmw-4n1J0c"


@app.get("/about", include_in_schema=False)
def about(request: Request):
    return templates.TemplateResponse(
        request,
        "about.html",
        {
            "title": "About",
            "brand_video_id": brand_video_id,
            "pillars": identity_pillars,
            "socials": socials,
        },
    )


@app.get("/contact", include_in_schema=False)
def contact_page(request: Request):
    return templates.TemplateResponse(
        request,
        "contact.html",
        {"title": "Contact", "contact": contact, "socials": socials},
    )


# --- JSON API (for programmatic use / Swagger docs testing) -------------------
@app.post("/api/posts", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
def create_post_api(
    post: PostCreate,
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),  # locked down — same password as /admin
):
    # .model_dump(exclude={"images"}) — images is a nested list of its own
    # schema, not a plain column on Post, so it can't be spread in directly
    # like the other fields. We handle it separately just below.
    new_post = Post(**post.model_dump(exclude={"images"}))
    db.add(new_post)
    db.flush()  # assigns new_post.id without fully committing yet, so we
                # can use it as the foreign key for the images below

    for index, image in enumerate(post.images):
        db.add(PostImage(post_id=new_post.id, sort_order=index, **image.model_dump()))

    db.commit()
    db.refresh(new_post)  # pulls back id, created_at, and the images relationship
    return new_post


# --- Admin (password-protected, not linked in the nav) ------------------------
@app.get("/admin", include_in_schema=False)
def admin_page(
    request: Request,
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),
):
    # Visiting this URL is what triggers the browser's login popup, since
    # require_admin runs before this function body does.
    all_posts = db.query(Post).order_by(Post.created_at.desc()).all()
    return templates.TemplateResponse(
        request, "admin.html", {"title": "DML", "posts": all_posts, "socials": socials}
    )


def _save_post_images(db: Session, post_id: int, image_urls: list[str], captions: list[str]) -> None:
    """
    Shared by both create and edit. The admin form has 3 fixed image-url/
    caption slots (no JavaScript needed to add more, at the cost of a hard
    cap of 3 per post for now). Blank slots are skipped rather than saved
    as empty rows.
    """
    sort_order = 0
    for url, caption in zip(image_urls, captions):
        url = url.strip()
        if not url:
            continue
        db.add(PostImage(
            post_id=post_id,
            image_url=url,
            caption=caption.strip() or None,
            sort_order=sort_order,
        ))
        sort_order += 1


@app.post("/admin/posts", include_in_schema=False)
def admin_create_post(
    category: str = Form(...),
    title: str = Form(...),
    description: str = Form(...),
    youtube_id: str = Form(""),
    image_url: str = Form(""),
    objective: str = Form(""),
    constraints: str = Form(""),
    approach: str = Form(""),
    outcome: str = Form(""),
    image_url_1: str = Form(""),
    caption_1: str = Form(""),
    image_url_2: str = Form(""),
    caption_2: str = Form(""),
    image_url_3: str = Form(""),
    caption_3: str = Form(""),
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),
):
    # `x or None` converts an empty string (what a blank HTML field submits
    # as — never truly absent) back into a real database NULL.
    new_post = Post(
        category=category,
        title=title,
        description=description,
        youtube_id=youtube_id or None,
        image_url=image_url or None,
        objective=objective or None,
        constraints=constraints or None,
        approach=approach or None,
        outcome=outcome or None,
    )
    db.add(new_post)
    db.flush()  # assigns new_post.id before we need it below

    _save_post_images(
        db, new_post.id,
        [image_url_1, image_url_2, image_url_3],
        [caption_1, caption_2, caption_3],
    )

    db.commit()

    # 303 See Other tells the browser "go do a fresh GET at this URL" —
    # the correct redirect after a form POST, so refreshing the page
    # afterward doesn't re-submit the form and create a duplicate post.
    return RedirectResponse(url="/admin", status_code=status.HTTP_303_SEE_OTHER)


@app.get("/admin/posts/{post_id}/edit", include_in_schema=False)
def admin_edit_post_form(
    post_id: int,
    request: Request,
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    return templates.TemplateResponse(
        request, "admin_edit.html", {"title": "DML", "post": post, "socials": socials}
    )


@app.post("/admin/posts/{post_id}/edit", include_in_schema=False)
def admin_edit_post(
    post_id: int,
    category: str = Form(...),
    title: str = Form(...),
    description: str = Form(...),
    youtube_id: str = Form(""),
    image_url: str = Form(""),
    objective: str = Form(""),
    constraints: str = Form(""),
    approach: str = Form(""),
    outcome: str = Form(""),
    image_url_1: str = Form(""),
    caption_1: str = Form(""),
    image_url_2: str = Form(""),
    caption_2: str = Form(""),
    image_url_3: str = Form(""),
    caption_3: str = Form(""),
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")

    post.category = category
    post.title = title
    post.description = description
    post.youtube_id = youtube_id or None
    post.image_url = image_url or None
    post.objective = objective or None
    post.constraints = constraints or None
    post.approach = approach or None
    post.outcome = outcome or None

    # Simplest correct way to handle "edit the image list": wipe the old
    # ones and re-save whatever's currently in the form. Simpler than
    # diffing which images changed, and the cascade delete-orphan on the
    # Post model means we can just clear the list directly.
    post.images.clear()
    db.flush()
    _save_post_images(
        db, post.id,
        [image_url_1, image_url_2, image_url_3],
        [caption_1, caption_2, caption_3],
    )

    db.commit()
    return RedirectResponse(url="/admin", status_code=status.HTTP_303_SEE_OTHER)


@app.post("/admin/posts/{post_id}/delete", include_in_schema=False)
def admin_delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(require_admin),
):
    post = db.get(Post, post_id)
    if post:
        db.delete(post)
        db.commit()
    return RedirectResponse(url="/admin", status_code=status.HTTP_303_SEE_OTHER)


# --- Error handlers ----------------------------------------------------------
# Only ONE handler per exception type actually runs — FastAPI keeps the last
# one registered. So we keep a single, corrected version of each here.

@app.exception_handler(StarletteHTTPException)
def http_exception_handler(request: Request, exc: StarletteHTTPException):
    message = exc.detail if exc.detail else "Something went wrong."

    # exc.headers matters specifically for 401s: require_admin() raises with
    # headers={"WWW-Authenticate": "Basic"} — that header is what tells the
    # browser "show your native login popup." Without forwarding it here,
    # the browser has no idea it's allowed to prompt, and just shows this
    # error page with no way to actually log in.
    if exc.status_code == status.HTTP_404_NOT_FOUND:
        return templates.TemplateResponse(
            request, "404.html", {"title": "Not Found", "message": message},
            status_code=exc.status_code,
            headers=exc.headers,
        )

    return templates.TemplateResponse(
        request,
        "error.html",
        {"title": "Error", "status_code": exc.status_code, "message": message},
        status_code=exc.status_code,
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
def validation_exception_handler(request: Request, exc: RequestValidationError):
    message = "Invalid request. Please check your input and try again."
    return templates.TemplateResponse(
        request,
        "error.html",
        {
            "title": "Invalid Request",
            "status_code": status.HTTP_422_UNPROCESSABLE_ENTITY,
            "message": message,
        },
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
    )
