---
name: real-content
description: |
  Replace placeholder, lorem, and generic filler with realistic, domain-specific content. Swap "Lorem ipsum", "Feature One", "$X/mo", and empty marketing adjectives for copy and data that a real product in this space would actually ship — plausible names, numbers, dates, prices, testimonials, and specifics grounded in the brief. Content realism is one of the biggest drivers of whether generated output reads as real or as a template.
triggers:
  - "real content"
  - "replace placeholder"
  - "remove lorem"
  - "realistic copy"
  - "fill with real data"
  - "make the content believable"
od:
  mode: utility
  category: marketing-creative
  preview:
    type: html
  craft:
    requires:
      - anti-ai-slop
      - typography-hierarchy
      - state-coverage
  example_prompt: |
    Run real-content on the current artifact: replace every placeholder and generic line with realistic, specific copy and data grounded in the brief.
---

# Real Content

Layout can be perfect and the page still looks fake if the words are "Lorem ipsum",
the features are "Feature One / Two / Three", and every adjective is "powerful,
seamless, innovative". Real, specific content is what makes a design read as a
product instead of a wireframe. This skill replaces filler with copy and data a
real company in this domain would ship.

Use it on any artifact once structure exists. Ground everything in the brief, the
product domain, and any supplied brand or reference material.

## Replace, don't decorate

Hunt and remove:

- **Lorem/placeholder text** — every `Lorem ipsum`, "Body copy here", "Lorem…".
- **Enumerated stubs** — "Feature One", "Card Title", "Item", "Section heading".
- **Placeholder data** — `$X/mo`, "1,234 users", "Company Name", `logo`, `[date]`,
  greyed avatar blocks, `example@email.com` where a real example fits.
- **Empty-calorie marketing** — strings of adjectives with no claim ("powerful,
  intuitive, seamless"), hero lines that say nothing specific.

Replace each with content that is:

- **Specific to the domain.** A fitness app's features name real things ("log a
  set in two taps", "weekly volume trends"), not "Feature One".
- **Plausible as data.** Prices, stats, dates, and names look real and internally
  consistent (a "founded 2019" company doesn't cite "10 years in business").
  Round realistically; avoid suspiciously perfect numbers.
- **Concrete in the hero.** The headline makes one clear, specific promise the
  page then supports — see `anti-ai-slop`. Cut the adjective pile-ups.
- **Right-sized.** Copy fits its container and the type hierarchy at every width
  (`typography-hierarchy`); rewrite, don't shrink the font, when it overflows.

## Cover the states, not just the happy path

Real products have text where AI drafts leave gaps — supply it (`state-coverage`):

- Empty states ("No projects yet — create your first"), loading and error copy,
  form validation messages, success confirmations, 404/permission copy.
- Realistic testimonials/logos placeholders labelled as such when real ones aren't
  available — never fabricate real people or brands. Use plainly illustrative
  names ("A. Okafor, Operations Lead") rather than impersonating a real individual.

## Honesty guardrails

- Do not invent fake statistics, awards, certifications, or customer counts and
  present them as fact. If the brief supplies none, use clearly illustrative,
  labelled example content — not fabricated proof.
- Do not impersonate real companies or people. Generic-but-believable stand-ins
  only, unless the brief provides the real ones.
- Match the brand voice from the brief or active design system; don't default to
  generic SaaS tone.

## Handoff

- What placeholder/filler was replaced, by section.
- Any content deliberately left as a labelled example (and why — e.g. no real
  testimonials supplied).
- Anything the user must supply to make the page fully real (real logos, legal
  copy, actual metrics).

## Best pairings

- Pair with **copywriting** / **marketing-psychology** for stronger messaging, and
  run **visual-qa-loop** afterwards since new copy lengths can change the layout.
