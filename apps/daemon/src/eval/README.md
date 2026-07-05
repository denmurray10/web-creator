# Output-quality eval harness

A deterministic scorer so prompt / model / skill changes can be A/B-compared
with a **stable, reproducible number** instead of by eye. It answers "did this
change actually improve output?" — the question you otherwise can only guess at.

## Why it's shaped this way

- **Generation is not run here.** Producing an artifact needs a real agent run
  (and your API key), so the harness deliberately scores *already-generated*
  HTML. You generate; the harness measures.
- **Scoring is static and deterministic.** Same input → same score, every time.
  That reproducibility is what makes a comparison meaningful (an LLM-judge is
  noisy; a rendered-contrast check needs a browser). It is a *proxy* for
  quality — it catches the common machine-detectable failure classes that
  correlate with "looks generated"; a browser + vision-judge "deep mode" is a
  future layer.

## The rubric

Six weighted dimensions, composite 0–100 (`scorer.ts`, `SCORER_VERSION`):

| Dimension | Weight | Catches |
|-----------|:------:|---------|
| content       | 0.22 | lorem, "Feature One", `$X`, placeholder data, adjective-slop |
| accessibility | 0.22 | missing alt/labels/landmarks, h1 count, focus removed, clickable divs |
| consistency   | 0.18 | font-size / color / spacing sprawl (token drift); rewards custom properties |
| anti-slop     | 0.18 | purple/blue glow gradients, cards-in-cards, emoji-as-icons |
| composition   | 0.12 | thin structure, repeated section shape (no page rhythm), flat centered stack; rewards varied layout — the "assembled vs designed" axis (`craft/section-patterns.md`) |
| semantics     | 0.08 | doctype, lang, viewport, div-soup ratio |

## Workflow

Compare two configs on the **same** brief so it's like-for-like:

```bash
od eval briefs                 # the canonical brief set to generate against
# → generate one brief on config A (e.g. stock) and config B (e.g. your fork)
od eval score fork.html --baseline stock.html
```

Output is a per-dimension scorecard plus the composite delta. Use it to justify
a prompt change, prove reasoning-effort/vision helps, or gate a regression.

`--json` emits the raw scorecard(s) for scripting (`jq`, dashboards, CI).

## API

- `POST /api/eval/score` `{ html }` → `{ scorecard }`
- `GET  /api/eval/briefs` → `{ briefs }`

No UI: comparing runs is a maintainer/CLI workflow. Bump `SCORER_VERSION` on any
scoring change so historical scorecards stay comparable to their own cohort.
