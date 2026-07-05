import { describe, expect, it } from 'vitest';

import { scoreArtifact, compareScorecards, SCORER_VERSION } from '../src/eval/scorer.js';

// A deliberately sloppy artifact: lorem, enumerated stubs, no landmarks, no
// alt, focus removed, token sprawl, an AI glow gradient.
const SLOPPY = `<html><head><style>
  .a{font-size:14px}.b{font-size:15px}.c{font-size:16px}.d{font-size:17px}
  .e{font-size:18px}.f{font-size:19px}.g{font-size:20px}.h{font-size:21px}
  .i{font-size:22px;color:#111}.j{color:#222}.k{color:#333}
  .hero{background:linear-gradient(135deg,#7c3aed,#6366f1)}
  button{outline:none}
</style></head><body>
  <div class="hero"><h1>Powerful, seamless, innovative, world-class platform</h1></div>
  <div><h1>Second h1</h1></div>
  <img src="hero.png">
  <input type="text">
  <p>Lorem ipsum dolor sit amet consectetur.</p>
  <div class="card"><div class="card">Feature One</div></div>
  <div>Card Title</div><div>Feature Two</div><div>Feature Three</div>
</body></html>`;

// A cleaner artifact: tokens, landmarks, alt/labels, one h1, focus, real copy.
const CLEAN = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    :root{--text:#1a1a1c;--muted:#6b6964;--accent:#c96442;--bg:#faf9f7;--space:8px;--radius:8px}
    body{font-size:16px;color:var(--text)}
    h1{font-size:40px}h2{font-size:24px}.lead{font-size:18px}.cap{font-size:13px}
    a:focus-visible{outline:2px solid var(--accent)}
  </style></head><body>
  <header><nav><a href="/">KnowledgeBase</a></nav></header>
  <main>
    <h1>Ship answers your team can actually find</h1>
    <p class="lead">Central docs, fast search, and permissions that match how ops teams work.</p>
    <img src="product.png" alt="Search results in the knowledge base">
    <form><label for="email">Work email</label><input id="email" type="email"></form>
  </main>
  <footer><p>Built for operations leads.</p></footer>
</body></html>`;

describe('eval scorer', () => {
  it('scores a clean artifact meaningfully higher than a sloppy one', () => {
    const clean = scoreArtifact(CLEAN);
    const sloppy = scoreArtifact(SLOPPY);
    expect(clean.composite).toBeGreaterThan(sloppy.composite + 20);
    expect(clean.composite).toBeGreaterThan(70);
    expect(sloppy.composite).toBeLessThan(70);
  });

  it('is deterministic — same input, same score', () => {
    expect(scoreArtifact(SLOPPY).composite).toBe(scoreArtifact(SLOPPY).composite);
    expect(scoreArtifact(SLOPPY).meta.scorerVersion).toBe(SCORER_VERSION);
  });

  it('surfaces the specific failure classes in the sloppy artifact', () => {
    const messages = scoreArtifact(SLOPPY)
      .dimensions.flatMap((d) => d.findings)
      .map((f) => f.message.toLowerCase());
    expect(messages.some((m) => m.includes('lorem'))).toBe(true);
    expect(messages.some((m) => m.includes('font size'))).toBe(true);
    expect(messages.some((m) => m.includes('alt'))).toBe(true);
    expect(messages.some((m) => m.includes('landmark') || m.includes('h1'))).toBe(true);
    expect(messages.some((m) => m.includes('gradient'))).toBe(true);
    expect(messages.some((m) => m.includes('focus'))).toBe(true);
  });

  it('weights sum to 1 and every dimension is present', () => {
    const card = scoreArtifact(CLEAN);
    expect(card.dimensions.map((d) => d.dimension).sort()).toEqual(
      ['accessibility', 'anti-slop', 'composition', 'consistency', 'content', 'semantics'],
    );
    const totalWeight = card.dimensions.reduce((s, d) => s + d.weight, 0);
    expect(totalWeight).toBeCloseTo(1, 5);
  });

  it('handles empty/garbage input without throwing', () => {
    expect(() => scoreArtifact('')).not.toThrow();
    expect(scoreArtifact('').composite).toBeTypeOf('number');
  });

  it('compareScorecards reports composite and per-dimension deltas', () => {
    const cmp = compareScorecards(scoreArtifact(SLOPPY), scoreArtifact(CLEAN));
    expect(cmp.delta).toBe(cmp.candidateComposite - cmp.baselineComposite);
    expect(cmp.delta).toBeGreaterThan(0);
    expect(cmp.dimensionDeltas).toHaveLength(6);
  });
});

// Composition needs page-sized fixtures (the section-structure checks gate on a
// word count so small components aren't dinged for lacking sections). Both pages
// carry the same clean prose; they differ only in section rhythm.
const FILLER =
  'Our team ships answers the whole company can find in seconds without pinging a colleague. ' +
  'Search understands intent, permissions follow your org chart, and every doc stays current as work moves. ' +
  'Operations leads use it to close the loop between question and answer across every shift and site.';

// Four sections, each a different layout — varied rhythm.
const VARIED = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    .hero{display:grid;grid-template-columns:1.4fr 1fr}
    .features{display:grid;grid-template-columns:repeat(3,1fr)}
    .showcase{display:grid;grid-template-columns:2fr 3fr}
    .cta{display:grid;grid-template-columns:1fr}
  </style></head><body><main>
  <section class="hero"><h1>Find answers fast</h1><p>${FILLER}</p></section>
  <section class="features"><h2>Features</h2><p>${FILLER}</p></section>
  <section class="showcase"><h2>In practice</h2><p>${FILLER}</p></section>
  <section class="cta"><h2>Start free</h2><p>${FILLER}</p></section>
</main></body></html>`;

// Four sections, all the same 3-column grid — no page rhythm.
const MONOTONOUS = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    .features{display:grid;grid-template-columns:repeat(3,1fr)}
    .team{display:grid;grid-template-columns:repeat(3,1fr)}
    .pricing{display:grid;grid-template-columns:repeat(3,1fr)}
    .logos{display:grid;grid-template-columns:repeat(3,1fr)}
  </style></head><body><main>
  <section class="features"><h2>Features</h2><p>${FILLER}</p></section>
  <section class="team"><h2>Team</h2><p>${FILLER}</p></section>
  <section class="pricing"><h2>Pricing</h2><p>${FILLER}</p></section>
  <section class="logos"><h2>Customers</h2><p>${FILLER}</p></section>
</main></body></html>`;

describe('eval scorer — composition', () => {
  const compositionOf = (html: string) =>
    scoreArtifact(html).dimensions.find((d) => d.dimension === 'composition')!;

  it('scores a varied page higher than one that repeats the same section shape', () => {
    expect(compositionOf(VARIED).score).toBeGreaterThan(compositionOf(MONOTONOUS).score);
  });

  it('flags the repeated section shape as a page-rhythm failure', () => {
    const messages = compositionOf(MONOTONOUS).findings.map((f) => f.message.toLowerCase());
    expect(messages.some((m) => m.includes('repeat') || m.includes('rhythm'))).toBe(true);
  });

  it('penalises a full page with no distinct sections', () => {
    const blob = `<!doctype html><html lang="en"><body><main><h1>All one blob</h1>
      <p>${FILLER}</p><p>${FILLER}</p><p>${FILLER}</p></main></body></html>`;
    const comp = compositionOf(blob);
    expect(comp.score).toBeLessThan(100);
    expect(comp.findings.some((f) => f.message.toLowerCase().includes('thin structure'))).toBe(true);
  });

  it('does not penalise small components for lacking page structure', () => {
    const button = `<button class="btn">Save changes</button>`;
    expect(compositionOf(button).score).toBe(100);
  });
});
