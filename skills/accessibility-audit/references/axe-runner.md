# axe-core runner

A zero-config way to run axe-core against the artifact in headless Chromium and
print violations grouped by impact. Adapt the URL/path to how the artifact is
served (preview URL, `file://` path, or a local static server).

## Playwright (preferred if available)

```bash
npx --yes playwright install chromium >/dev/null 2>&1 || true
```

```js
// axe-audit.mjs — run:  node axe-audit.mjs <url-or-file>
import { chromium } from 'playwright';

const target = process.argv[2];
if (!target) { console.error('usage: node axe-audit.mjs <url-or-file>'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : 'file://' + require('node:path').resolve(target);

const browser = await chromium.launch();
const results = [];
for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: 'networkidle' });
  // Inject axe-core from the CDN so no local dependency is required.
  await page.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js' });
  const r = await page.evaluate(async () => await window.axe.run(document, {
    resultTypes: ['violations'],
  }));
  results.push([name, r.violations]);
  await page.close();
}
await browser.close();

for (const [name, violations] of results) {
  console.log(`\n=== ${name} — ${violations.length} violation type(s) ===`);
  for (const v of violations.sort((a, b) => rank(b.impact) - rank(a.impact))) {
    console.log(`[${(v.impact || 'minor').toUpperCase()}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
    for (const n of v.nodes.slice(0, 5)) console.log(`    ${n.target.join(' ')}`);
  }
}
function rank(i) { return { critical: 3, serious: 2, moderate: 1, minor: 0 }[i] ?? 0; }
```

## No Node / no browser

If you cannot run the script, do not fabricate a clean result. Fall back to
`wcag-checklist.md`, read the source and (if available) the rendered screenshots,
and state in the handoff that the audit was manual.

## Reading the output

- Fix every `critical` and `serious` violation. Common ones: `color-contrast`,
  `label`, `button-name`, `link-name`, `image-alt`, `aria-required-attr`,
  `landmark-one-main`, `heading-order`.
- Re-run after fixes and confirm the count dropped. axe catches roughly 40% of
  issues — a clean axe run is necessary, not sufficient; still walk the manual
  keyboard and focus checks.
