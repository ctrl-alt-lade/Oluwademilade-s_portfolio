# DML Portfolio — Frontend Feature Spec (living doc)

Purpose: a precise enough brief to hand to Antigravity (or any dev tool) without
re-explaining context. Update this as decisions get made — treat it the same
way the original project spec doc worked.

## Guiding principle
The current backend (FastAPI + Jinja2 + Supabase Postgres, admin-driven Post
model) is working and tested — treat it as load-bearing. Frontend
implementation is framework-agnostic (vanilla JS/CSS, or a JS library, is all
fair game). A full framework rewrite (e.g. decoupling into a separate React
app consuming the API) is NOT the first move — the features below are all
achievable layered on top of the existing server-rendered templates. Revisit
a bigger architecture change only if a specific feature turns out to
genuinely require it, and treat that as a deliberate, flagged decision, not
a default.

---

## 1. Design system — kept as-is, on purpose
Colors and fonts already exist and are cohesive (Playfair Display headings +
DM Sans body, hairline-border grid aesthetic, 4 themes: Signal, Hacker,
Paper, Obsidian). Redoing this now would undo a lot of settled work for no
clear gain — so the recommendation is: **keep the existing system as the
foundation**, and have every new "fun" element pull its color from the
active theme's existing CSS variables (`--accent-solid`, `--bg`, etc.)
rather than introducing new hardcoded colors. This is what makes the new
stuff feel like part of the same site instead of a bolted-on demo, and it
means switching themes automatically re-colors the cursor/sphere/etc. too,
for free.

**Split in how expressive things get, by section:**
- **Structural pages** (Home base layout, Videography, Engineering,
  Volleyball, About, Contact): current restrained, hairline-grid aesthetic
  stays dominant.
- **Wildcard page** (Art & Design — merged Digital Art + Design): allowed to
  be visually looser — this is where the rotating sphere lives, and where
  any future "break the brand a bit" ideas should land first.
- **Global layer** (applies everywhere): custom cursor, video autoplay
  behavior — these aren't page-specific, they're part of how the whole site
  feels to use.

---

## 2. Custom cursor — volleyball
**Feasibility: straightforward.** Standard technique: hide the native
cursor (`cursor: none`), track mouse position via a `mousemove` listener,
and move a small fixed-position element (the volleyball) to follow, with
CSS `transition`/easing so it lags slightly behind the real pointer instead
of snapping — that lag is what makes it feel alive rather than robotic.

**Behavior spec:**
- Volleyball icon (simple SVG, not a photo) replaces the pointer
- Subtle rotation tied to movement direction/speed as it moves — like it's
  spinning from travel, not just sliding
- On hover over a clickable element (link, button, card), a small state
  change — scale up slightly, or a thin ring in the theme's accent color
- On click, a quick squash/bounce animation (the volleyball compresses and
  releases) — a tiny reward moment, not a big animation
- **Must be disabled on touch devices** — custom cursors on mobile
  are meaningless (no real pointer) and can actively break tap interactions
  if not explicitly turned off. Detect via `(hover: hover) and (pointer: fine)`
  media query, fall back to the normal system cursor otherwise.

---

## 3. Video autoplay on scroll
**Feasibility: doable, not scrapped.** This isn't actually much more complex
than plain embedding — it's a well-established pattern: YouTube's IFrame
Player API (not just a static `<iframe src="...">`) gives JS control to
call `.playVideo()`/`.pauseVideo()`, combined with an `IntersectionObserver`
that watches when each video scrolls into/out of view.

**Behavior spec:**
- Videos embed inline (no more redirect to YouTube, now that embedding is
  enabled on all 5) — replacing the current thumbnail-links-out pattern
- When a video scrolls into view (say, 50%+ visible), it starts playing
  automatically
- **Must start muted** — browsers block unmuted autoplay outright, no way
  around this; show a visible unmute button on/near the player instead
- When scrolled out of view, it pauses (don't let 6 videos all play at once
  as someone scrolls fast — also just bad for performance)
- Only one video plays at a time — if a second one scrolls into view while
  another is already playing, pause the first

**Brand intro video (About page) — special case:**
- This one autoplays immediately on page load, not scroll-gated like the
  rest — it's the anchor piece, should just be running when the page opens
- Also muted-by-default with an unmute control (same browser restriction
  applies)
- Consider looping it, since it's acting more like a hero/ambient piece than
  a "watch once" video — your call once you see it in place

---

## 4. Art & Design — rotating sphere gallery
**Feasibility: the most technically involved piece here, but doable without
needing a full WebGL/3D library** — achievable with CSS 3D transforms
(`transform: rotateY() translateZ()` on each image, positioned around a
circle) plus JS handling the rotation loop and state transitions. A
lightweight library (e.g. anime.js or GSAP for the easing/transitions) would
make the hover/click transitions feel smoother than hand-rolled CSS
transitions, worth considering during implementation.

**Behavior spec, matching what you described:**
- Sits on the Home page, directly below the featured videography section
- Thumbnail images (pulled from the merged Art & Design category — both
  Digital Art and Design posts feed the same sphere) arranged in a circular
  formation, facing outward
- Idle state: slow continuous auto-rotation
- Hover on one image: rotation stops, that image smoothly turns to face the
  viewer straight-on (not just "the sphere freezes wherever it was" — it
  specifically reorients)
- Click: that image scales up to cover a large portion of the viewport
  (a lightbox-style expand, not a full page navigation)
- Closing the expanded view (click outside, or an X) returns it to the
  sphere, rotation resumes

This is the one feature I'd budget the most build/testing time for — the
hover-to-face-forward interpolation and the expand/collapse transition are
both the kind of thing that looks janky if rushed and genuinely good if
tuned. Worth treating as its own milestone rather than something to bang out
alongside everything else.

---

## 5. New: Art & Design tab (merges Digital Art + Design)
You mentioned wanting to show volunteer design work, treated like Digital
Art. Backend-wise this is minor (add `"design"` as a 5th category value —
low-cost, non-destructive, matches the "not first option, not thrown out"
rule from your constraint since it's a one-line schema change, not an
architecture change).

**Decision: merged into one tab** — "Art & Design" — with a category
filter/toggle at the top of the page (Digital Art / Design / All), rather
than two separate nav items. Both categories still feed the same home page
sphere together. Nav stays at 7 items (Home, Videography, Engineering,
Volleyball, Art & Design, About, Contact).

---

## Summary — what's confirmed vs. still open

| Feature | Status |
|---|---|
| Volleyball custom cursor | Spec'd, ready to build |
| Scroll-triggered video autoplay | Spec'd, ready to build |
| Brand intro video autoplay-on-load | Spec'd, ready to build |
| Rotating sphere gallery | Spec'd, ready to build — biggest single task |
| Design category (backend) | Spec'd, ready to build |
| Art & Design nav structure | **Resolved** — merged tab with filter toggle |
| Color/font system | Resolved — keep existing, wildcard pages get more freedom |

---

## Status: Batch 1 complete, Batch 2 below

---

# BATCH 2 — Visual Identity & Layout Overhaul

Batch 1's features (cursor, autoplay, sphere, Art & Design merge) are working.
This batch changes the base visual language itself — card arrangement, page
layouts, and the theme system all get reworked. Bigger scope than Batch 1;
build and review incrementally, one section at a time.

## 6. Theme system — reduced to 3, colors pinned to the official Brand Guide

**Remove entirely:** Hacker (green) and Obsidian (dark/silver) themes — CSS
variable blocks, background textures, swatch preview gradients, and
`aria-label`s. Swatch picker goes from 4 buttons to 3.

**Keep, unchanged:** Signal theme. It already matches the Brand Guide's core
palette exactly (`--bg: #0A0F1A` / Void, `--surface: #0C3B6E` / Deep
Current, `--accent-solid: #1A5FA8` / Signal Blue, `--heading: #C8D8EC` /
Silver Frame). Nothing to change here.

**Keep, unchanged:** Paper theme (white/cream + orange). Not part of the
official 5-color palette, but you've explicitly chosen to keep it — treat it
as an intentional secondary theme, not something to reconcile with the
brand doc.

**New theme — "Lens"** (white + blue, the Brand Guide's defined light mode):
```
--bg: #F5F7FA          /* Lens White */
--surface: #E8EEF5     /* light tint derived from Silver Frame, for cards */
--accent-solid: #1A5FA8 /* Signal Blue — same accent as Signal theme */
--accent: linear-gradient(135deg, #1A5FA8, #0C3B6E)
--heading: #0C3B6E     /* Deep Current — per Brand Guide's light-mode logo rule */
--text: #1C2733        /* near-navy, not pure black — softer on white */
--body-text: #3A4A5C
--muted: rgba(28, 39, 51, 0.55)
--border: rgba(12, 59, 110, 0.12)
--border-mid: rgba(12, 59, 110, 0.22)
--faint: rgba(12, 59, 110, 0.05)
```

**Ambient background textures, redone per theme:**
- **Signal:** keep as-is (circuit-grid + node dots) — this is literally the
  Brand Guide's spec for the Signal theme already.
- **Lens:** new — same circuit-grid concept as Signal, recolored to Signal
  Blue at 6–12% opacity on the white background. The Brand Guide's "Always
  Include" rules explicitly call for this circuit-grid texture on every
  branded surface — Lens should honor that the same way Signal does, just
  inverted for a light background.
- **Paper:** keep the existing dot-grid/breadboard texture — it's a
  deliberate variation (breadboard motif, not literal circuit grid) that
  still reads as "engineering detail woven into texture," matching the
  spirit of the Brand Guide's aesthetic principle even though the exact
  colors are outside the official palette.

---

## 7. Card arrangement — replaced per-section, not globally
The flat hairline-grid card layout is being replaced with three different
physical metaphors, one per content type. This is the biggest visual change
in this batch — each is its own build effort.

### Engineering — floating clipboards
- Each engineering post renders as a clipboard-shaped card (rectangular
  "paper" with a clip/clasp detail at the top, subtle paper-texture or
  lined-paper feel) rather than a flat bordered card
- Clipboards are scattered/positioned freely across the page (not aligned
  to a strict grid), each with a independent slow floating/bobbing
  animation (gentle vertical drift, slightly different speed/offset per
  card so they don't move in sync) — reinforces "lab report" physicality
  and the "floating in space" request
- Click navigates to the existing engineering detail page — consider a
  brief "lift toward viewer" transition on click before navigating, so it
  feels like picking the clipboard up
- Mobile: floating/scattered positioning likely needs to simplify to a
  single column with the bobbing animation kept but positions linearized —
  full scatter layout doesn't translate well to narrow viewports

### Art & Design — museum wall, horizontal scroll
- Each piece renders inside a picture frame (mat border + frame styling
  around the image — a visual frame, not just a card border)
- Laid out along a horizontal "wall" — user scrolls sideways to move down
  the gallery, rather than a vertical grid
- Implementation: CSS scroll-snap (`overflow-x: auto`, `scroll-snap-type: x
  mandatory`, each frame `scroll-snap-align: center`) is the simplest
  robust approach — no heavy JS required for the core mechanic
- This is the full-tab experience — distinct from the home page sphere
  preview (Batch 1), which stays as a compact rotating teaser. Clicking a
  piece in the sphere could deep-link into this wall at that piece's
  position, if straightforward — nice-to-have, not required
- The category filter toggle (Digital Art / Design / All) from Batch 1
  still applies here — filtering changes which frames appear on the wall

### Volleyball — proposed: corkboard
Not specified by you, so here's a recommendation that keeps the theme
internally consistent: all three metaphors above are physical objects you'd
find in real spaces (a clipboard, a gallery wall) — a **corkboard with
pinned photos** (slightly tilted, a pushpin or piece of tape per photo)
continues that pattern, and tonally it's the right register: more casual
than a formal museum wall, less rigid than a lab clipboard. It also doesn't
force any "achievement" framing — a corkboard just holds whatever's pinned
to it, which fits keeping this section light rather than performance-heavy.

### Videography (Home + full page) — full-width stacked rows, not a grid
Height constraint (important): rows should NOT fill the entire viewport height. A video that takes up the whole screen leaves no visual hint that there's more content below — people may not realize they should keep scrolling. Cap each row's height (e.g. video sized to a max height around 60–70vh, or a fixed max-height in px, whichever reads better in practice) so the next row/section always peeks in at the bottom of the viewport as a scroll cue. Full-bleed width is fine and matches the reference site — full-bleed height is what needs to be avoided.
---

## Summary — Batch 2

| Item | Status |
|---|---|
| Theme reduction (remove Hacker, Obsidian) | Spec'd |
| Signal theme | Unchanged — already exact |
| Paper theme | Unchanged — kept by choice, flagged as non-Brand-Guide |
| Lens theme (new) | Spec'd with exact Brand Guide values |
| Per-theme ambient textures redone | Spec'd |
| Engineering — floating clipboards | Spec'd — most novel layout, budget real time |
| Art & Design — museum wall scroll | Spec'd |
| Volleyball — corkboard | Proposed, needs your OK |
| Videography — full-width stacked rows | Spec'd, reference confirmed |

---

# BATCH 3 — Per-theme background redesign

Problem identified after seeing Batch 2 live: Signal, Paper, and Lens have
different colors but share the same underlying dot-grid pattern language —
they end up feeling like the same background recolored three times, not
three distinct atmospheres. This batch replaces each theme's ambient
background with a genuinely different *pattern*, not just a different
palette. Direction confirmed below — build all three.

Signal — solid color, no texture

Revised: scrap the circuit-grid-with-pulses idea. On reflection, most award-recognized dark sites just use a clean solid background — the texture was adding busyness without adding much. Signal's background becomes a plain solid --bg (Void, 
#0A0F1A), no grid, no animation, no overlay. (Note: this does step away from the Brand Guide's literal "circuit-grid texture on every branded surface" rule — worth knowing that's a deliberate deviation, but a reasonable one if the textured version genuinely didn't look right in practice. Paper and Lens below are unaffected — this change is Signal-only.)

### Paper — engineer's notebook
Replace the current breadboard dot-grid entirely. New texture: faint
graph-paper ruling (thin grid lines, notebook-paper style) with a small
number of sparse, hand-sketched-looking schematic doodles scattered around
at low opacity — a gear, a resistor symbol, a circuit squiggle. Warmer and
more personal than the old breadboard pattern; doodles should be sparse
enough to read as texture, not clutter.

### Lens — blueprint
New texture built around an actual technical-blueprint aesthetic: thin
line-work, faint dimension/measurement tick marks (like you'd see
annotating distances on a real blueprint sheet), possibly a few ghost/
outline schematic silhouettes at very low opacity. This is the theme where
"engineer's light mode" gets to be almost literal — blueprints are
white/light background + blue line work, which is exactly this theme's
palette already.

All three should stay subtle enough to not compete with foreground content
— same opacity range as before (roughly 6–12%, per the Brand Guide's
general texture guidance) unless testing shows a specific effect needs to
be dialed differently to read correctly at that low an opacity (e.g. the
Signal pulse might need brief moments of higher opacity to be visible at
all, then fade back down).

## Status: ready for handoff
This spec, together with the current codebase, should be enough context for
Antigravity to continue.

---

# BATCH 4 — Contact page social links

Current contact page social list renders each platform as a full-width
boxed row (icon + label), leaving a large empty/unused area next to each
label — reads as unfinished, not intentional whitespace.

**Fix:** replace that boxed list with an icon-only horizontal row —
Instagram, YouTube, TikTok, Twitter/X icons side by side, no labels, no
per-item background box. Reuse the existing icon assets already used in the
footer (`_social_icons.html`) rather than adding new ones.

**Add a dock-style hover effect:** icons magnify/scale up slightly on
hover (macOS dock-style magnification), before linking out to the
respective social profile on click. This can apply to the footer's icon row
too for consistency, not just the contact page, since they're the same
icon set — your call whether to unify both or leave the footer as a subtler
static version and reserve the magnify effect for the contact page
specifically.

BATCH 5 — Home page: Identity sphere

A second rotating sphere, same interaction mechanic as the Art & Design sphere (Batch 1) but different purpose: this one represents the site's sections/identity pillars, not gallery images.

Content: four floating icons, one per identity pillar — matches what's currently hardcoded inside About page's identity-pillars section (The Craft → Videography, The Engineer's Journey → Engineering, Digital Art Showcase → Art & Design, The Athlete → Volleyball). Each icon represents one pillar/page.

Behavior:

Icons float/rotate slowly, same idle motion as the Art & Design sphere
Hovering an icon pauses rotation and brings it to face the viewer (same interaction pattern as Batch 1's sphere)
On hover/focus, a small card pops up showing that pillar's title + description — reuse the exact text already written for that pillar on the About page, don't write new copy
Clicking the card (or the icon) navigates directly to that pillar's page (/work, /engineering, the Art & Design tab, /volleyball)

Placement: Home page, positioned BEFORE the featured videography/work section — so the page order becomes: hero → identity sphere → featured work → (rest of home page as it currently is).

Data source — recommended backend change: the four pillars' title + description text currently lives hardcoded directly inside about.html's markup. For the sphere to show the same content without copy-pasting it into a second location (which would drift out of sync the next time either gets edited), move this into a single shared Python data structure — a small list of dicts in main.py, same pattern as the existing services/socials lists — and have both about.html and the new home page sphere render from that one source. This is a minor, low-risk backend change (moving static content out of a template into a Python list, not touching the database or any route logic) — flagging it explicitly per the "not first choice but not thrown out" rule, and recommending it here since the alternative (two hardcoded copies of the same four descriptions) is a real content-drift risk going forward.

BATCH 6 — Videography layout: film strip (supersedes earlier row layout)

This replaces the "full-width stacked rows" videography layout from Batch 2/Batch 3 (the one modeled on the Mathis Biabiany reference site). That approach is being scrapped in favor of a film strip — don't keep both, the row layout should be fully removed, not left as a fallback.

Visual reference: a vertical film strip — sprocket/perforation holes running down both edges of the strip, video frames stacked in sequence inside it, matching the classic film-reel look (attached reference image showed 3 strip variants; go with the plain/clean frame style, not the aged/ scratched or numbered-countdown variants — those were just showing the concept, not a literal aesthetic request).

Behavior spec:

Applies to both the Home page and the Videography (/work) page
The strip does NOT take up the full page — constrained width (a narrow vertical column, not edge-to-edge) and the strip scrolls vertically within/alongside the page as the user scrolls, rather than each frame individually filling the viewport
Each "frame" in the strip holds one video — reuse the existing scroll-triggered autoplay mechanic from Batch 1 (muted, plays when in view, one at a time, unmute control) inside each frame
Project details (title, description) are placed BESIDE the strip, not overlaid on top of the frame or stacked below it — likely a two-column layout: strip on one side, a text panel that updates/highlights to match whichever frame is currently in view on the other side
Home page: same constraint as before — first 3 videos only, teaser behavior unchanged, just reskinned into the strip
/work: full strip, all videos

Note on complexity: this is a more custom visual build than the row layout it replaces (perforated strip edges, precise frame alignment, syncing the side text panel to whichever frame is in view) — treat it as its own focused build, verify it looks right at a few different viewport widths before considering it done, since a film-strip metaphor breaks visually if it doesn't hold up on resize.