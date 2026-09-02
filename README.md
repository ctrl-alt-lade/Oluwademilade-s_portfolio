# DML Portfolio — Oluwademilade Faminu

A personal portfolio site for Oluwademilade Faminu (@dmlmedia01) — "The Engineer Who Tells Stories." Built with FastAPI, Jinja2 templates, and a Supabase (Postgres) database, with a password-protected admin panel so new work can be published without touching code. Deployed on Vercel.

## 🌐 Live Site

`https://oluwademilade-faminu.vercel.app`

## 📁 Project Structure

```text
.
├── main.py                    # FastAPI app — all routes, page + admin + API
├── database.py                 # SQLAlchemy engine/session setup (Supabase Postgres)
├── models.py                   # Post + PostImage tables
├── schemas.py                  # Pydantic request/response validation
├── auth.py                     # Password protection for /admin (HTTP Basic)
├── requirements.txt
├── .env.example                 # Template for DATABASE_URL / ADMIN_PASSWORD
├── .gitignore
│
├── templates/
│   ├── layout.html              # Shared nav, footer, theme picker — every page extends this
│   ├── home.html                # Landing page — featured work, identity carousel, art/design preview
│   ├── work.html                # Videography — film strip layout
│   ├── engineering.html         # Engineering — floating clipboard cards
│   ├── engineering_detail.html  # Individual project lab-report breakdown
│   ├── art_design.html          # Art & Design — museum wall gallery (merged Digital Art + Design)
│   ├── volleyball.html          # Volleyball — corkboard layout
│   ├── about.html
│   ├── contact.html
│   ├── admin.html               # Post creation form + manage list
│   ├── admin_edit.html          # Edit an existing post
│   ├── 404.html
│   ├── error.html
│   └── _*.html                  # Shared partials/macros (social icons, admin form, post grid)
│
└── static/
    ├── styles.css                # All site styling — theme system, layouts, animations
    ├── app.js                    # Theme picker persistence, general site JS
    └── (feature scripts)         # Custom cursor, rotating spheres, autoplay-on-scroll, etc.
```

Unlike a static HTML site, pages here are server-rendered by FastAPI at request time — shared elements (nav, footer, social icons, the admin form) live once in `layout.html` and a few partials, not duplicated across every page.

## 🎨 Theme System

Three selectable themes, switched via a swatch picker in the nav:

- **Signal** — black + blue, the core brand palette (Void, Deep Current, Signal Blue)
- **Paper** — white + warm orange, a deliberate secondary theme outside the core brand palette
- **Lens** — white + blue, the brand's official light-mode palette, with a blueprint-style background

The selected theme is stored in `localStorage` and applied via a `data-theme` attribute on `<html>`, driving CSS custom properties throughout `styles.css` — no per-component theme overrides needed.

## 🛠 How it Works

- `main.py` defines every route — public pages, the JSON API, and the admin CRUD endpoints — and queries `Post` rows from the database rather than hardcoded content.
- `models.py` / `schemas.py` define one shared `Post` table across all categories (videography, engineering, volleyball, art/design), plus a `PostImage` table for posts with multiple gallery images (engineering breakdowns, art pieces).
- `auth.py` gates `/admin` and all post-mutating routes behind a shared password (HTTP Basic Auth) — no public sign-up, single admin.
- `static/styles.css` holds the full design system: the 3-theme setup, the hairline-grid base aesthetic, and the per-section layout treatments (film strip, floating clipboards, museum wall, corkboard).
- Interactive features (custom volleyball cursor, scroll-triggered video autoplay, the rotating art/design sphere, the identity-pillar orbit carousel) are implemented in vanilla JS/CSS layered on top of the server-rendered templates — no frontend framework.

## 🚀 Deployment

Hosted on **Vercel** (native FastAPI support, auto-detected from `main.py`), backed by a **Supabase** Postgres database.

1. Push to GitHub.
2. Import the repo on Vercel — no build command needed.
3. Set environment variables in Vercel's project settings: `DATABASE_URL` (Supabase pooled connection string) and `ADMIN_PASSWORD`.
4. Deploy.

## 🧪 Local Development

```bash
pip install -r requirements.txt
cp .env.example .env   # fill in your own DATABASE_URL and ADMIN_PASSWORD
fastapi dev main.py
```

Visit `http://127.0.0.1:8000`.

## ✏️ Making Changes

- **Content** (projects, art pieces, engineering write-ups): don't edit HTML — log in at `/admin` and use the post form. Content lives in the database, not in the templates.
- **Page structure/layout**: edit the relevant template in `templates/`.
- **Styling, themes, animations**: `static/styles.css`.
- **Static site data that rarely changes** (services list, contact info, socials): still hardcoded in `main.py`, by design — not worth a database table for content that's edited by hand a few times a year.

## 📄 License

Personal portfolio content © Oluwademilade Faminu. Feel free to reference the structure or approach for your own project — please don't reuse the personal content (bio, project write-ups, brand identity) as your own.