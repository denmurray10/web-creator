# Section pattern library

A curated corpus of section-level compositions that genuinely look
designed, not assembled. The active `DESIGN.md` (or the locked direction)
decides the palette, type stack, and posture; `color.md` and
`typography.md` decide how to render a given element; `laws-of-ux.md`
decides the cognitive *why* (how many tiers, where the primary action
anchors). **This file decides the concrete section shapes to compose
from** — the missing layer between "I picked a color system" and "I have
a page."

> Distilled from the public conventions of well-made product and
> marketing pages (Linear, Stripe, Vercel, Notion, Mercury, and the
> editorial-web tradition) and the in-repo `plugins/community/hallmark`
> catalogue. Patterns here are structural archetypes, not screenshots to
> clone — they carry rhythm, hierarchy, and proportion, never a specific
> brand's pixels.

## How to use this library

The failure mode this file exists to prevent is **inventing every
section from the model's average** — which converges on the same
hero → three-icon-cards → pricing → FAQ → four-column-footer skeleton
every time. Instead:

1. **Sample, don't invent.** For each section the page needs, pick a
   named pattern below by intent, not by habit. Name it out loud at the
   structure gate (e.g. "Features: alternating media rows — the product
   has three deep capabilities, not nine shallow ones").
2. **Compose the whole page, then vary.** A page is a *sequence* of
   sections, not a bag of them. Apply the page-rhythm rule below so two
   adjacent sections never share the same shape, density, and background.
3. **Aim for ~80% proven pattern + ~20% distinctive move**, per
   `anti-ai-slop.md`. The pattern is the floor that keeps the page
   competent; the 20% is where the page earns its identity. Never let the
   20% be a *different section pattern per section* — that reads as
   restlessness, not design.
4. **Structure is brand-agnostic.** These patterns say nothing about
   which accent or which serif. A hero split works in editorial, SaaS,
   and brutalist directions alike; the direction dresses it.

## Page rhythm — the meta-rule

The single strongest "designed" signal is that sections *differ from
their neighbours*. Before placing sections, decide the rhythm:

- **Alternate density.** One tight, information-dense section, then one
  that breathes. Uniform density across every section reads as a wall.
  (`laws-of-ux.md` § Aesthetic-Usability; `anti-ai-slop.md` P2.)
- **Alternate width.** Contained (max ~72rem) → full-bleed → contained.
  A page where every section is the same centered column is the template
  tell.
- **Alternate surface.** Base paper → a single tinted or inverted band
  (used at most 1–2× per page) → base paper. The inverted band is a
  scarce resource; spend it on the highest-stakes section (usually the
  final CTA), not on every other one.
- **Never repeat a shape back-to-back.** Two three-column card grids in a
  row read as one broken grid. If two sections both want cards, change
  one to rows, a bento, or a list.
- **Cap the section count.** Most landing pages are stronger at 5–7
  sections than 10. Each section must earn its scroll; if you can't name
  the job a section does, cut it.

---

## Hero

The first viewport decides whether the rest of the page gets read. It
carries one idea and one action, at the largest type on the page.

**What good looks like:** a clear scan path (eyebrow → headline → one
line of support → one primary action), asymmetric framing, and the hero
occupying 70–90% of the first viewport — never `min-height: 100vh` with
everything vertically centered (`anti-ai-slop.md`; hallmark gate 7).

- **H-Split — copy left, media right.** Headline + support + primary CTA
  in a ~5/7 or 1/1.4 grid, product UI / screenshot / illustration on the
  other side. The default for anything with a product to show. Collapse
  to stacked below ~60rem.
- **H-Clipped — media bleeds past the edge.** As H-Split, but the media
  extends 8–15% past the viewport's right edge (`overflow-x: clip` on the
  hero only). Implies "there's more product than fits." Needs a real,
  clean screenshot; drop the clip on mobile (it reads as broken).
- **H-Statement — centered type, minimal support.** A short headline
  (≤ 7 words) centered with one line under it and a single CTA. Earns the
  centering only in editorial / manifesto / launch contexts, and only
  when at most two elements are centered and the rest breaks alignment.
- **H-Inline-demo — the product is the hero.** Headline small and high,
  a live/interactive product moment (a real form, a working widget, a
  code block that runs) as the centerpiece. Best for dev tools and apps
  where showing beats telling.

**Anti-pattern:** eyebrow + headline + subhead + two equal-weight
buttons all centered over a purple→blue gradient. That is the archetypal
AI hero. Give the two actions a clear primary/secondary weight, break at
least one element off the center axis, and drop the trust gradient.

## Navigation

Persistent chrome. Its job is orientation and the one path forward, not
a sitemap.

- **N-Wordmark line.** Wordmark left, 2–4 links, one right-aligned
  action. Correct only when the site genuinely has ≤ 3–4 destinations.
- **N-Floating pill.** A centered rounded bar that detaches from the top
  edge, often frosted on scroll. Reads as modern-SaaS / atmospheric.
- **N-Minimal.** Wordmark only (or wordmark + a single link). Editorial,
  single-page, and launch pages. The most under-used, most confident nav.
- **N-App shell.** Left sidebar + top bar for dashboards and consoles —
  destinations are persistent, not marketing links. Pair with
  `state-coverage.md`.

**Anti-pattern:** the 5-inline-links + button-right full-width bar on
*every* page regardless of destination count is the most-recognised AI
nav fingerprint. Reach for N-Minimal or N-Floating unless the link count
truly justifies the full bar. Serial-position matters: anchor the most
important items at the two ends (`laws-of-ux.md` § Serial Position).

## Social proof / logo wall

The trust anchor directly below the hero. It buys permission to keep
reading.

- **P-Logo row.** A single row of 4–6 customer/partner logos,
  optically size-normalised and desaturated to one weight so they read as
  a set, not a scrapbook. Optional "Trusted by teams at" lead-in.
- **P-Count band.** One concrete number with a short label
  ("Shipping for 2,400 teams") — stronger than a logo row when the logos
  aren't recognisable.
- **P-Marquee.** A slow horizontal logo scroll — only with a
  pause-on-hover/focus control, and only when there are genuinely too
  many logos for one row.

**Anti-pattern:** mismatched full-colour logos at different visual sizes,
or invented company names/logos. If real logos aren't available, use a
count band or a real testimonial instead — never fabricate proof
(`anti-ai-slop.md` § Invented metrics).

## Features / value sections

The core of the page: what it does and why it matters. Pick the pattern
by the *shape of the value*, not by reflex.

- **F-Alternating rows (zig-zag).** 3–4 deep capabilities, each a
  media-left/text-right row that flips every other row. Use when each
  feature deserves a paragraph and an image. The workhorse for
  substantial products.
- **F-Bento.** An asymmetric grid of tiles of varying span, where the
  tiles together describe *one system*. Use when features are
  interrelated (a platform), not independent. One tile leads; the rest
  support. Never a uniform equal-tile grid — that's just cards with extra
  steps.
- **F-Peer cards.** A 3-column (desktop) grid of icon + title + one line,
  reserved for features that are genuinely *peer-level and shallow*
  (e.g. "Fast · Private · Open"). Cap at 3–4; use monoline SVG icons with
  `currentColor`, never emoji. This is the single most over-used AI
  pattern — reach for it last, not first.
- **F-Lead + supporting.** One dominant feature (large, with real
  product detail) followed by a tighter row of 2–3 secondary ones.
  Applies Pareto: the 20% of features that carry the journey get the
  visual weight (`laws-of-ux.md` § Pareto).

**Anti-pattern:** three identical icon-title-blurb cards with emoji
icons and lorem body, repeated for every capability the product has.
Vary the shape to match the value; a deep feature in a shallow card
undersells it.

## Stats / metrics

Proof through numbers. One anchored figure beats four equal ones.

- **S-Row.** 3–4 big numbers with terse labels in a single band. Give
  one the most weight (`laws-of-ux.md` § Von Restorff) rather than four
  interchangeable figures.
- **S-Dominant.** One oversized headline number + a sentence of context.
  Strongest when a single metric is the whole story.
- **S-Inline.** Numbers embedded in a narrative sentence rather than a
  band — quieter, editorial, and harder to fake.

**Anti-pattern:** invented precision ("10× faster", "99.9% uptime")
with no source. Use a real figure, or a labelled placeholder, or a
different section. A count-up animation does not make an invented number
true (`anti-ai-slop.md` § Invented metrics; `animation-discipline.md`).

## Pricing

The decision surface. Its job is to make the *right* choice easy, not to
list every plan equally.

- **PR-Three-tier anchored.** Three tiers with the middle (or intended)
  plan visually elevated — raised, bordered in accent, badged
  "Recommended" — and priced to anchor the comparison. The default for
  most SaaS. Exactly one plan is emphasised; exactly one CTA per card is
  filled (the recommended one), the others outline.
- **PR-Two-tier.** Free/Pro or Personal/Team. The cleanest possible
  decision — use it whenever a third tier isn't real.
- **PR-Single + checklist.** One plan, a clear price, and an honest
  feature list. Confident; good for indie and prosumer tools.
- **PR-Toggle.** Monthly/annual switch that renders the annual saving as
  a concrete dollar delta, not just a "-20%" badge (`laws-of-ux.md`
  § Anchoring).

**Structural recipe:** align feature rows across cards so the eye can
compare across, not just down; keep the recommended tier within the
first two scanned positions; one primary action, sized to matter
(`laws-of-ux.md` § Fitts). **Anti-pattern:** four or more equal-weight
tiers with no recommendation (choice overload); a feature-parity wall
with 30 undifferentiated checkmarks.

## Testimonials / voice of customer

Human trust. Depth beats breadth — one specific, attributable quote
outperforms a wall of generic praise.

- **T-Pull-quote.** A single strong quote set large, with full
  attribution (name, role, company, and a real photo or logo). Often the
  best testimonial section is exactly one.
- **T-Card row.** 2–3 quote cards, each fully attributed. Use when you
  have genuinely distinct voices (different roles or use cases), not
  three variations of "it's great".
- **T-Proof pairing.** A quote paired with the concrete result it
  produced (a real metric + a real name). The most persuasive shape when
  the data exists.

**Anti-pattern:** three five-star cards with lorem quotes and generated
avatars, or an auto-advancing carousel with no pause control (a WCAG
2.2.2 failure). Unattributed praise reads as invented; if you don't have
a real quote, use a different proof pattern.

## FAQ / objection handling

The last-mile section that removes the final reasons not to act. Order it
by the objections that actually block the decision.

- **FAQ-Accordion.** Stacked questions that expand on click. Use the
  `grid-template-rows: 0fr → 1fr` expand pattern with the house easing;
  start all collapsed. Best when there are 6+ questions.
- **FAQ-Two-column list.** Questions and answers laid out openly in two
  columns, no interaction — better than an accordion when there are ≤ 5
  short answers and hiding them adds friction for nothing.
- **FAQ-Categorised.** Tabs or grouped headings for genuinely different
  topic clusters (billing vs. security vs. product). Only when the
  question count justifies the grouping (`laws-of-ux.md` § Miller).

**Anti-pattern:** an accordion used to hide five one-line answers, or an
FAQ that dodges the real objection with soft marketing questions
("What makes you so great?"). Answer the thing the buyer is actually
worried about.

## CTA band

The conversion moment. One idea, one action, maximum clarity — this is
where centering and the inverted surface are *earned*.

- **CTA-Statement.** A short closing line + a single primary action,
  centered on a scarce inverted/accent band. The canonical final
  section; spend the page's one bold surface here.
- **CTA-Inline capture.** Copy left, a single-field email/waitlist form
  right — removes the click-through when the ask is low-commitment. Wire
  the form states per `form-validation.md`.
- **CTA-Split next-step.** Two clearly-ranked paths ("Start free" primary
  / "Talk to sales" secondary) when the audience genuinely bifurcates —
  never two equal-weight buttons.

**Anti-pattern:** a CTA band as loud as the hero, or a second primary
action competing with the first. The close should feel inevitable, not
like a restart of the pitch (`laws-of-ux.md` § Peak-End — end strong).

## Footer

The closing structure. Its size should match the site's actual surface
area, not a template default.

- **Ft-Minimal.** Wordmark + a few links + legal, one row. Correct for
  most single-product and marketing sites.
- **Ft-Statement.** An oversized wordmark or closing line as a
  deliberate final beat, with links demoted beneath. Confident and
  editorial.
- **Ft-Sitemap.** Multi-column link groups — reserved for sites that
  genuinely have that many destinations (docs hubs, large products), not
  a five-page site.
- **Ft-Newsletter.** A single subscribe field + minimal links, when
  ongoing contact is the goal.

**Anti-pattern:** the four-column link wall + social-icon row + tiny
copyright on a site with five pages. It manufactures a sitemap the site
doesn't have and is a top AI fingerprint. Match the footer to the real
structure.

---

## Common mistakes

- **Same shape twice in a row.** Two card grids, two zig-zag rows, two
  centered statements back-to-back. Break the rhythm (see Page rhythm).
- **F-Peer cards as the default features answer.** It's the last resort,
  not the first — most products have deep, unequal features that a
  three-card row flattens.
- **Every section centered and contained.** Alternate width and
  alignment; reserve center for the hero statement and the CTA.
- **Spending the inverted band everywhere.** One bold surface per page.
  If every other section is inverted, none of them are special.
- **Proof you don't have.** Invented logos, stats, and testimonials fail
  `anti-ai-slop.md` at P0. When the real proof is missing, change the
  pattern, not the truth.
- **A section with no job.** If you can't state the one thing a section
  does for the reader, it's padding — cut it and let the page breathe.
