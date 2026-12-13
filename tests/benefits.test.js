import test from 'node:test';
import assert from 'node:assert/strict';
import { canadaChildBenefit, gstCredit, albertaChildFamilyBenefit, householdBenefits } from '../app/js/benefits.js';
import { compareAll } from '../app/js/engine.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('CCB matches the CRA 2026-27 worked examples', () => {
  near(canadaChildBenefit(60000, 2, 0), 13376, 1);
  near(canadaChildBenefit(125000, 2, 0), 7889.28, 0.01);
  near(canadaChildBenefit(30000, 1, 1), 8157 + 6883, 0);
});

test('CCB reduction is continuous at the second threshold', () => {
  for (const kids of [1, 2, 3, 4]) {
    const below = canadaChildBenefit(82847, kids, 0);
    const above = canadaChildBenefit(82847.01, kids, 0);
    near(below, above, 1);
  }
});

test('GST credit maximums and zero points match the published figures', () => {
  near(gstCredit(30000, { couple: false, children: 0 }), 679);
  near(gstCredit(30000, { couple: true, children: 0 }), 890);
  near(gstCredit(30000, { couple: false, children: 1 }), 1124);
  near(gstCredit(60012, { couple: false, children: 0 }), 0, 0.1);
  near(gstCredit(64232, { couple: true, children: 0 }), 0, 0.1);
  near(gstCredit(73592, { couple: false, children: 2 }), 0, 0.1);
  near(gstCredit(15000, { couple: false, children: 0 }), 445 + (15000 - 11564) * 0.02);
});

test('ACFB base and working components', () => {
  const a = albertaChildFamilyBenefit(40000, 40000, 2);
  near(a.base, 2293 - 0.1207 * (40000 - 28116), 0.01);
  near(a.working, 1494);
  near(albertaChildFamilyBenefit(55000, 55000, 1).working, 782 - 0.034 * (55000 - 47115), 0.01);
  assert.equal(albertaChildFamilyBenefit(10000, 10000, 0).total, 0);
});

test('retained corporate profit is not counted as family net income', () => {
  const [, , divsOnly] = compareAll(150000, { payout: 0 });
  assert.equal(divsOnly.netIncome, 0);
  const full = compareAll(150000, { payout: 1 })[2];
  assert.ok(full.netIncome > full.dividends, 'dividends are grossed up');
});

test('a spouse income reduces benefits only for couples', () => {
  const base = { netIncome: 30000, earnedIncome: 30000, under6: 1, age6to17: 0 };
  const single = householdBenefits({ ...base, spouseIncome: 80000, couple: false });
  const couple = householdBenefits({ ...base, spouseIncome: 80000, couple: true });
  assert.ok(couple.total < single.total);
});
