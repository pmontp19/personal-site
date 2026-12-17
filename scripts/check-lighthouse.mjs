import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { categories, audits } = JSON.parse(
  readFileSync(process.argv[2], "utf8"),
);
const performance = categories.performance.score;
const accessibility = categories.accessibility.score;
const cls = audits["cumulative-layout-shift"].numericValue;
const lcp = audits["largest-contentful-paint"].numericValue;
const observed = audits.metrics.details.items[0].observedLargestContentfulPaint;
console.table({ performance, accessibility, cls, lcp, observed });
// A simulated mobile network adds latency even when the server is local.
assert.ok(performance >= 0.98 && accessibility === 1);
assert.ok(cls === 0 && observed < 1000 && lcp < 2000);
