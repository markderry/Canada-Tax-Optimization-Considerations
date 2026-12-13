import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bracketTax,
  cppOnEarnings,
  personalTax,
  corporateTax,
  employee,
  soleProprietor,
  corporation,
  corporationOptimized,
  compareAll,
} from '../app/js/engine.js';
import { FEDERAL, ALBERTA } from '../app/js/taxdata.js';

const near = (actual, expected, tol = 0.02) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('federal bracket tax at the first threshold', () => {
  near(bracketTax(58523, FEDERAL.brackets), 58523 * 0.14);
});

test('combined 2026 marginal rates match the documented table', () => {
  const marginal = (income) => {
    const a = personalTax({ income });
    const b = personalTax({ income: income + 1 });
    return b.total - a.total;
  };
  near(marginal(30000), 0.22, 0.0005);
  near(marginal(100000), 0.305, 0.0005);
  near(marginal(170000), 0.38, 0.0005);
  // Inside the federal BPA phase-out the effective rate is slightly higher than the table.
  assert.ok(marginal(200000) > 0.42);
  near(marginal(300000), 0.47, 0.0005);
  near(marginal(400000), 0.48, 0.0005);
});

test('2026 CPP maximums', () => {
  const cpp = cppOnEarnings(1_000_000);
  near(cpp.base + cpp.enhanced, 4230.45);
  near(cpp.cpp2, 416);
});

test('no personal tax on income below the basic personal amounts', () => {
  assert.equal(personalTax({ income: 15000 }).total, 0);
});

test('corporate tax uses 11% to $500k and 23% above', () => {
  near(corporateTax(500000).tax, 55000);
  near(corporateTax(650000).tax, 55000 + 150000 * 0.23);
});

test('every scenario accounts for the full pool (net + retained + tax)', () => {
  for (const pool of [20000, 75000, 150000, 400000, 900000]) {
    for (const r of compareAll(pool, { customSalary: 40000, payout: 0.7 })) {
      near(r.netCash + r.retained + r.totalTax, pool, 0.05);
    }
  }
});

test('owner salary is capped by what the corporation can afford', () => {
  const r = corporation(50000, { salary: 500000 });
  assert.ok(r.salary < 50000);
  assert.ok(r.netCash > 0);
});

test('retaining all profit defers personal tax', () => {
  const r = corporation(200000, { salary: 0, payout: 0 });
  assert.equal(r.personalTax, 0);
  near(r.retained, 200000 - 200000 * 0.11);
});

test('optimized salary is never worse than dividends only', () => {
  for (const pool of [60000, 120000, 250000, 600000]) {
    const best = corporationOptimized(pool);
    const divs = corporation(pool, { salary: 0 });
    assert.ok(best.totalTax <= divs.totalTax + 0.5);
  }
});

test('employee and sole proprietor scenarios are sensible at $100k', () => {
  const e = employee(100000);
  const s = soleProprietor(100000);
  assert.ok(e.netCash > 0 && s.netCash > 0);
  // Sole proprietors pay both CPP halves from the same budget, but employees lose employer EI too.
  assert.ok(s.payrollTax > 0 && e.payrollTax > 0);
  assert.ok(e.effectiveRate < 0.4 && s.effectiveRate < 0.4);
});

test('Alberta and federal data are in ascending bracket order', () => {
  for (const { brackets } of [FEDERAL, ALBERTA]) {
    for (let i = 1; i < brackets.length; i++) assert.ok(brackets[i][0] > brackets[i - 1][0]);
  }
});

test('retained profit carries deferred personal tax, so a low payout is not a free lunch', () => {
  const pool = 250000;
  const full = corporation(pool, { salary: 3500, payout: 1 });
  const none = corporation(pool, { salary: 3500, payout: 0 });
  assert.equal(full.deferredTax, 0);
  assert.ok(none.deferredTax > 0);
  assert.ok(none.effectiveRate > 0.3);
  // Paying everything out later costs the same personal tax as paying it out now.
  near(none.afterTaxValue, full.afterTaxValue, 0.05);
});
