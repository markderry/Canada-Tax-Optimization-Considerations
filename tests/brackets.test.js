import test from 'node:test';
import assert from 'node:assert/strict';
import { personalTax } from '../app/js/engine.js';

// Independent reference: statutory rates per documented 2026 bracket, hard-coded
// so a change to taxdata.js that breaks a bracket is caught here.
const FED = [[58523, 0.14], [117045, 0.205], [181440, 0.26], [258482, 0.29], [Infinity, 0.33]];
const AB = [[61200, 0.08], [154259, 0.10], [185111, 0.12], [246813, 0.13], [370220, 0.14], [Infinity, 0.15]];

function tiered(income, brackets) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (income > lower) tax += (Math.min(income, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

function bpa(income) {
  if (income <= 181440) return 16452;
  if (income >= 258482) return 14829;
  return 16452 - (16452 - 14829) * ((income - 181440) / (258482 - 181440));
}

function reference(income) {
  const fed = Math.max(tiered(income, FED) - 0.14 * bpa(income), 0);
  const ab = Math.max(tiered(income, AB) - 0.08 * 22769, 0);
  return { fed, ab };
}

// One income inside each combined federal + Alberta bracket, with the
// expected marginal rate (federal + Alberta, plus the BPA phase-out effect).
const phaseOut = (0.14 * (16452 - 14829)) / (258482 - 181440);
const cases = [
  { income: 15000, marginal: 0 }, // below both basic personal amounts
  { income: 40000, marginal: 0.14 + 0.08 },
  { income: 60000, marginal: 0.205 + 0.08 }, // federal bracket 2, AB bracket 1
  { income: 90000, marginal: 0.205 + 0.10 },
  { income: 120000, marginal: 0.26 + 0.10 }, // federal bracket 3
  { income: 170000, marginal: 0.26 + 0.12 }, // AB bracket 3
  { income: 200000, marginal: 0.29 + 0.13 + phaseOut }, // federal 4, AB 4, BPA phase-out
  { income: 300000, marginal: 0.33 + 0.14 }, // federal 5, AB 5
  { income: 500000, marginal: 0.33 + 0.15 }, // top bracket
];

for (const { income, marginal } of cases) {
  test(`marginal rate at $${income.toLocaleString()} is ${(marginal * 100).toFixed(2)}%`, () => {
    const step = 100;
    const rate = (personalTax({ income: income + step }).total - personalTax({ income }).total) / step;
    assert.ok(Math.abs(rate - marginal) < 1e-6, `got ${rate}, expected ${marginal}`);
  });

  test(`total tax at $${income.toLocaleString()} matches the reference calculation`, () => {
    const { fed, ab } = reference(income);
    const result = personalTax({ income });
    assert.ok(Math.abs(result.federal - fed) < 0.01, `federal ${result.federal} vs ${fed}`);
    assert.ok(Math.abs(result.alberta - ab) < 0.01, `alberta ${result.alberta} vs ${ab}`);
  });
}

test('tax increases monotonically across every bracket boundary', () => {
  const edges = [0, 15000, 58523, 61200, 117045, 154259, 181440, 185111, 246813, 258482, 370220, 600000];
  let last = -1;
  for (const income of edges) {
    const { total } = personalTax({ income });
    assert.ok(total >= last, `tax fell at ${income}`);
    last = total;
  }
});
