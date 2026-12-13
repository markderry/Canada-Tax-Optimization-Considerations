import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, monthlyPayment, marginalRate, returnSensitivity, upfrontEquityLoan, mortgagePayoff, DEFAULTS } from '../app/js/debt-strategy.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('mortgage payment amortizes the balance to zero', () => {
  const pmt = monthlyPayment(400000, 0.045, 25);
  let bal = 400000;
  for (let i = 0; i < 300; i++) bal = bal * (1 + 0.045 / 12) - pmt;
  near(bal, 0, 0.5);
});

test('Smith Manoeuvre converts the whole mortgage into HELOC debt over the amortization', () => {
  const r = simulate({ ...DEFAULTS, years: 25, applyRefund: false, helocRate: 0, totalReturn: 0, dividendYield: 0 });
  near(r.final.mortgageWith, 0, 1);
  near(r.final.heloc, 400000, 1);
  near(r.final.portfolio, 400000, 1);
});

test('with no interest and no return the strategy is a wash', () => {
  const r = simulate({ ...DEFAULTS, helocRate: 0, totalReturn: 0, dividendYield: 0 });
  near(r.final.netAdvantage, 0, 1);
});

test('year-1 refund on a loan equals interest times the marginal rate', () => {
  const income = 100000;
  const r = simulate({ ...DEFAULTS, mode: 'loan', income, loanAmount: 100000, helocRate: 0.055, dividendYield: 0, totalReturn: 0, years: 1 });
  near(r.final.interest, 5500, 0.01);
  near(r.final.benefit, 5500 * marginalRate(income), 0.01);
  near(marginalRate(income), 0.305, 1e-6);
});

test('a loan with zero return loses money even after the deduction', () => {
  const r = simulate({ ...DEFAULTS, mode: 'loan', dividendYield: 0, totalReturn: 0, years: 10 });
  assert.ok(r.final.netAdvantage < 0);
});

test('returns above the after-tax cost of borrowing produce a positive advantage', () => {
  const r = simulate({ ...DEFAULTS, mode: 'loan', totalReturn: 0.1, years: 15 });
  assert.ok(r.final.netAdvantage > 0);
});

test('net advantage rises with the investment return', () => {
  const s = returnSensitivity(DEFAULTS, [-0.02, 0.02, 0.06, 0.1]);
  for (let i = 1; i < s.length; i++) assert.ok(s[i].netAdvantage > s[i - 1].netAdvantage);
});

test('reinvesting the refund beats keeping it when returns exceed the loan rate', () => {
  const on = simulate({ ...DEFAULTS, totalReturn: 0.09, applyRefund: true });
  const off = simulate({ ...DEFAULTS, totalReturn: 0.09, applyRefund: false });
  assert.ok(on.final.netAdvantage > off.final.netAdvantage);
});

test('after-tax cost of borrowing is the rate times one minus the marginal rate', () => {
  const r = simulate(DEFAULTS);
  near(r.afterTaxCostRate, DEFAULTS.helocRate * (1 - r.marginal), 1e-9);
});

test('home equity is borrowed up front within the 80% combined and 65% HELOC limits', () => {
  assert.equal(upfrontEquityLoan(500000, 400000), 0);
  assert.equal(upfrontEquityLoan(700000, 400000), 160000);
  assert.equal(upfrontEquityLoan(1000000, 100000), 650000);
  const r = simulate({ ...DEFAULTS, homeValue: 700000 });
  assert.equal(r.upfront, 160000);
  assert.ok(r.rows[0].heloc > 160000);
});

test('applying refunds to the mortgage shortens its payoff; without refunds it does not', () => {
  const on = mortgagePayoff({ ...DEFAULTS, applyRefund: true });
  assert.ok(on.yearsRemoved > 0 && on.yearsRemoved < DEFAULTS.amortYears);
  near(on.payoffYears + on.yearsRemoved, DEFAULTS.amortYears, 1e-9);
  const off = mortgagePayoff({ ...DEFAULTS, applyRefund: false });
  near(off.yearsRemoved, 0, 0.01);
});

test('keeping the portfolio skips the sale tax', () => {
  const sold = simulate({ ...DEFAULTS });
  const kept = simulate({ ...DEFAULTS, sellAtEnd: false });
  assert.ok(sold.final.liquidationTax > 0);
  assert.equal(kept.final.liquidationTax, 0);
  near(kept.final.netAdvantage - sold.final.netAdvantage, sold.final.liquidationTax, 1e-6);
});
