// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { buildSrcdoc } from '../../src/runtime/srcdoc';

// The tweaks bridge grew a schema handshake so the host can render a native
// TweaksPanel instead of only toggling the artifact's in-iframe panel:
//
//   bridge → host  od:tweaks-schema   (knobs scraped from .tw-panel DOM)
//   host → bridge  od:tweaks-set      (click the matching button[data-val])
//   host → bridge  od:tweaks-reset    (click #tw-reset)
//   host → bridge  od:tweaks-schema-request (re-post after iframe swaps)
//
// The scraper reads the wrap-template DOM shape (design-templates/tweaks/
// assets/wrap.html), which keeps every already-generated artifact compatible
// without regeneration — there is no manifest-side knob contract.
describe('injectTweaksBridge — schema handshake', () => {
  const out = buildSrcdoc('<!doctype html><html><head></head><body>hi</body></html>');

  it('always ships the bridge with the schema scraper', () => {
    expect(out).toMatch(/<script[^>]*data-od-tweaks-bridge/);
    // Scraper anchors: wrap-template row/host classes and the pressed marker.
    expect(out).toContain(".querySelectorAll('.tw-row')");
    expect(out).toContain(".querySelector('.tw-swatches, .tw-seg')");
    expect(out).toContain("'aria-pressed'");
    expect(out).toContain("type: 'od:tweaks-schema'");
  });

  it('handles the host-driven knob protocol', () => {
    expect(out).toContain("'od:tweaks-set'");
    expect(out).toContain("'od:tweaks-reset'");
    expect(out).toContain("'od:tweaks-schema-request'");
    // Set drives the artifact's own handlers via a real click, not by
    // mutating styles directly — state persistence stays artifact-owned.
    expect(out).toContain('.click()');
  });

  it('keeps the legacy visibility protocol intact', () => {
    expect(out).toContain("'od:tweaks-panel-visible'");
    expect(out).toContain("type: 'od:tweaks-panel-state'");
    expect(out).toContain("type: 'od:tweaks-available'");
    expect(out).toContain('data-od-tweaks-hidden');
  });
});
