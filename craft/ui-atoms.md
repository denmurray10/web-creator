# UI atom library

A curated inventory of the core UI atoms a page is assembled from —
button, link, field, select, card, nav, table, badge, tabs, dialog,
alert. It exists so the agent **drops in one proven, consistent atom
system** instead of hand-writing a slightly different button, card, and
input in every section. That drift — three buttons with three radii, two
card shadows, inputs that validate differently — is the clearest "many
hands, no system" tell, and it's cheaper to prevent here than to
reconcile later.

This is the component-level sibling to [`section-patterns.md`](section-patterns.md):
section-patterns decides the page's *sections and rhythm*; this decides
the *building blocks* those sections are made of. When a brand design
system is active, its reference component manifest supplies the concrete
shapes and this file supplies the universal recipe, states, and
anti-pattern applied on top. With no active brand, this *is* the
component inventory.

> Structure and behavior only — brand-agnostic. Palette, type, and radius
> *values* come from the active `DESIGN.md` or the locked direction, bound
> through tokens. `state-coverage.md` owns which data-states must exist,
> `form-validation.md` owns validation timing, `accessibility-baseline.md`
> owns focus/label/contrast floors, `color.md` owns accent rationing; this
> file cross-references them rather than repeating them.

## Shared atom contract

Every atom obeys these, so the per-atom entries below stay short:

- **Bind to tokens, never inline values.** Surfaces use `--bg` / `--surface`,
  text `--fg` / `--muted`, edges `--border`, one accent `--accent`, radius
  `--radius-sm|md|lg|pill`, spacing the `--space-*` 4px scale, elevation
  `--elev-ring|raised`, motion `--motion-fast|base` + `--ease-standard`.
  If an atom needs a value with no token, add a named token to `:root` —
  do not hardcode hex/px (`anti-ai-slop.md`).
- **Reuse one system.** One button family, one card shape, one field
  style across the whole page. A second variant must be a deliberate,
  named exception, not an accident of a new section.
- **Interactive atoms ship every interaction state:** rest, hover,
  `:focus-visible` (visible ring ≥3:1, shown instantly, never animated),
  `:active`, `disabled`, and — where the atom triggers work — `loading`.
  Data surfaces additionally cover the five states in `state-coverage.md`.
- **Signal with more than color.** Status, selection, and errors pair the
  color with an icon, text, weight, or position (`accessibility-baseline.md`).
- **Icons are 1.5–1.8px-stroke monoline SVG with `currentColor`** — never
  emoji, never a colored icon that fights the accent budget.
- **Hit target ≥24×24 CSS px** (44px on primary mobile actions); spacing
  between adjacent targets counts as much as size.

---

## Controls

### Button
The page's primary affordance. Three variants, one family:
- **Primary** — `--accent` fill, `--accent-on` text, `--radius-md`; `:hover`
  → `--accent-hover`, `:active` → `--accent-active` + 1px nudge.
- **Secondary** — `--surface` (or transparent) fill, `1px --border`, `--fg`
  text.
- **Ghost/quiet** — no fill or border, `--fg`/`--muted` text, hover tints
  the surface.

One primary per view (`laws-of-ux.md` § Selective Attention). Label is a
verb ("Start tracking", not "Get started"). `loading` swaps label for a
spinner + keeps width (no layout jump) and sets `aria-busy`; `disabled`
drops opacity and removes pointer events. **Anti-pattern:** emoji in the
label, a gradient fill, two-line wrapping (`white-space: nowrap` on nav/CTA
buttons), or two equal-weight "primary" buttons side by side.

### Link
Inline links underline (or carry a clear affordance) and use `--fg` with an
`--accent` or thicker underline on hover — reserve an `--accent`-colored
link for when there's no CTA competing on the same screen, since links
count against the 2-accent-uses cap (`color.md`). Standalone "text CTAs"
get an arrow that translates 2px on hover. **Anti-pattern:** color-only
links with no underline in body copy; `href="#"` placeholders.

### Text field
`<label>` (always visible, never placeholder-as-label) + control + a
persistent helper/error slot that reserves height so validation doesn't
shift layout. Rest `1px --border`; `:focus-visible` `--accent` border +
`--focus-ring`; error `--danger` border + `role="alert"` message + the
input value preserved. Validate on blur, clear the error the instant it's
valid (`form-validation.md`). **Anti-pattern:** placeholder as the only
label; red text with no icon/message; clearing input on error.

### Select / dropdown
Prefer a native `<select>` for one-of-many (free keyboard + mobile UX).
A custom listbox is justified only for search, multi-select, or rich rows,
and then needs `role="listbox"`, roving focus, type-ahead, and Esc-to-close.
Show the current value, not a permanent "Select…". **Anti-pattern:** a
custom dropdown that reimplements native behavior worse (no keyboard, no
Esc).

### Checkbox / radio / switch
Checkbox = independent options; radio = one-of-set; switch = an instant
on/off system state (not a form value to submit later). Each has a clickable
`<label>`, a ≥24px target, and a visible `:focus-visible` ring. Switches
animate the thumb with `--motion-fast`; reduced-motion snaps. **Anti-pattern:**
a switch used where a checkbox belongs (deferred form state), or a tap
target smaller than the glyph.

---

## Containers

### Card
A grouped surface: `--surface` bg, `--radius-lg`, `1px --border` **or** a
soft `--elev-raised` — not both, and never a colored left-border tile. Parts
in order: optional media → title → body → optional single action. Interactive
cards (whole card is a link) get one focusable anchor and a hover lift via
`transform` + shadow, never a layout-shifting border. **Anti-pattern:**
cards inside cards; `--radius` + shadow + colored left border stacked into
the canonical "AI dashboard tile"; six cards where a table was wanted.

### Nav bar
Wordmark + destinations + at most one action. Which shape (inline line,
floating pill, minimal) is a `section-patterns.md` § Navigation decision;
the atom mechanics: sticky navs declare a `--banner-height` and out-paint
in-page sticky heads, frost via `backdrop-filter` on scroll, and collapse
to a disclosure (button + `aria-expanded` panel) below ~60rem with a
focus-trapped open menu. **Anti-pattern:** the 5-links-plus-button-right
bar on a 2-destination site; a mobile menu that doesn't trap focus or close
on Esc.

### Table / data row
`<table>` with a real `<thead>`; numbers right-aligned with
`font-variant-numeric: tabular-nums`; text left. Row separation by hairline
`--border`, not heavy zebra striping. Sticky header on long tables; row
hover tints the surface. Carries the five data states (`state-coverage.md`)
— especially an empty state that isn't a blank, and an edge state that
survives 10k rows and long strings. **Anti-pattern:** a grid of `<div>`s
faking a table (kills semantics + a11y); center-aligned numeric columns.

---

## Feedback & disclosure

### Badge / chip / tag
Small status or metadata token: tinted background under 5% surface area,
`--radius-pill` or `--radius-sm`, paired with an icon or text so it's not
color-only. **Status** badges map to `--success`/`--warn`/`--danger` at low
tint; **filter** chips are toggleable with a clear selected state. **Anti-pattern:**
a wall of accent-colored badges (blows the accent budget); badges that
encode meaning by color alone.

### Alert / toast
Inline alert = a persistent panel inside the flow (`role="alert"` for
errors, `role="status"` for info) stating what happened + recovery. Toast =
transient, bottom or top-corner **consistently across the artifact**,
dismissible, auto-dismiss pausable on hover/focus (WCAG 2.2.1), never for
critical errors. Prefer silent success + Undo over a celebratory toast.
**Anti-pattern:** toasts at different positions per call; a toast carrying
an error the user must act on.

### Tabs
`role="tablist"` + `role="tab"`/`aria-selected` + `role="tabpanel"`, arrow-key
roving focus, one active indicator (underline or pill) animated with
`--motion-fast`. Use for peer views of the same subject, not for sequential
steps (that's a wizard). **Anti-pattern:** tabs that scroll-jump the page on
select; div-and-onclick tabs with no roles or keyboard support.

### Dialog / modal
`<dialog>` or `role="dialog"`/`aria-modal`, a labelled title, focus moved in
on open and restored on close, focus trapped while open, Esc + backdrop-click
to dismiss, and background scroll locked. Reserve for focused decisions or
short forms. Prefer an inline expand or an optimistic action + Undo over a
modal for anything reversible. **Anti-pattern:** a confirm modal for an
undoable action; a modal with no focus management or no Esc.

---

## Assembly rules

- **Pick the atom set once, reuse it everywhere.** The value is a page that
  looks built by one hand — same button, field, and card in every section.
- **Match the atom to the job.** Six feature cards vs a table vs a
  definition list is a real choice (`laws-of-ux.md`, `section-patterns.md`),
  not "cards by default".
- **Every interactive atom carries its states before you move on** — a rest-
  only button is a half-built control, and the missing states are the most
  common silent AI-UI failure (`state-coverage.md`).
- **Compose, don't nest.** Atoms sit beside each other; a card holding a card
  holding a card is the over-nesting smell (`anti-ai-slop.md`).

## Common mistakes

- Three button styles across one page because each section reinvented one.
  Define the family once.
- Placeholder text standing in for a `<label>` — fails the moment the user
  types.
- The rounded card with a colored left border — the single most-recognised
  AI tile. Drop the radius or the border.
- Color-only status (a red dot, a green pill) with no icon or text.
- A grid of `<div>`s emulating a `<table>`, or `<div onclick>` emulating a
  button — both discard semantics and keyboard access.
- Shipping only the populated state: no loading, empty, error, or edge on
  the fields, tables, and cards that need them.
