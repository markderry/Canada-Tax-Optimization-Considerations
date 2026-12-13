// Debt strategy planner engine: Smith Manoeuvre and non-registered investment loans (Alberta, 2026 tax rates).
// Monthly debt mechanics, annual tax settlement. See docs/11-debt-strategy-model.md.
import { personalTax } from './engine.js';

export const DEFAULTS = {
  mode: 'smith', // 'smith' | 'loan'
  income: 120000, // taxable income before the strategy
  mortgage: 400000,
  homeValue: 500000, // equity above 80% loan-to-value is borrowed up front (Smith mode)
  mortgageRate: 0.045,
  amortYears: 25,
  loanAmount: 100000, // lump-sum investment loan (loan mode)
  helocRate: 0.055,
  dividendYield: 0.03, // eligible dividends, reinvested
  totalReturn: 0.07, // dividend yield + capital growth
  years: 20,
  sellAtEnd: true, // deduct the capital gains tax from selling the portfolio in the final year
  applyRefund: true, // use the tax refund to pay down the mortgage (Smith) or loan
};

export function monthlyPayment(balance, annualRate, years) {
  const r = annualRate / 12;
  const n = years * 12;
  if (balance <= 0) return 0;
  return r === 0 ? balance / n : (balance * r) / (1 - (1 + r) ** -n);
}

const MAX_COMBINED_LTV = 0.8;
const MAX_HELOC_LTV = 0.65;

/** Credit available against existing equity: combined debt <= 80% of value, HELOC alone <= 65%. */
export function upfrontEquityLoan(homeValue, mortgage) {
  return Math.max(Math.min(homeValue * MAX_COMBINED_LTV - mortgage, homeValue * MAX_HELOC_LTV), 0);
}

export function marginalRate(income) {
  const step = 100;
  return (personalTax({ income: income + step }).total - personalTax({ income }).total) / step;
}

function liquidationTax(income, value, basis) {
  const gain = Math.max(value - basis, 0);
  return personalTax({ income: income + gain / 2 }).total - personalTax({ income }).total;
}

/** Years until the mortgage is gone with the strategy (refunds applied to it), versus the scheduled amortization. */
export function mortgagePayoff(input = {}) {
  const p = { ...DEFAULTS, ...input };
  if (p.mode !== 'smith' || p.mortgage <= 0) return { payoffYears: 0, yearsRemoved: 0 };
  const horizon = Math.min(Math.ceil(p.amortYears), 40);
  const rows = simulate({ ...p, years: horizon }).rows;
  let prev = p.mortgage;
  for (const row of rows) {
    if (row.mortgageWith <= 0.5) {
      const payoffYears = row.year - 1 + prev / (prev - row.mortgageWith);
      return { payoffYears, yearsRemoved: Math.max(p.amortYears - payoffYears, 0) };
    }
    prev = row.mortgageWith;
  }
  return { payoffYears: p.amortYears, yearsRemoved: 0 };
}

export function simulate(input = {}) {
  const p = { ...DEFAULTS, ...input };
  const smith = p.mode === 'smith';
  const growthRate = p.totalReturn - p.dividendYield;
  const baseTax = personalTax({ income: p.income }).total;

  let mortB = smith ? p.mortgage : 0; // mortgage with the strategy
  let mortA = smith ? p.mortgage : 0; // mortgage if all spare cash just pays it down
  const upfront = smith ? upfrontEquityLoan(p.homeValue, p.mortgage) : 0;
  let heloc = smith ? upfront : p.loanAmount;
  let value = smith ? upfront : p.loanAmount;
  let basis = value;
  let cumOop = 0; // out-of-pocket cash (loan mode)
  let surplusA = 0; // cash the no-strategy path saves after its mortgage is paid off
  let cashKept = 0; // refunds not reinvested
  let cumInterest = 0;
  let cumRefund = 0;
  let cumRefundInterest = 0;
  let cumRefundDividends = 0;
  const payment = monthlyPayment(smith ? p.mortgage : 0, p.mortgageRate, p.amortYears);
  const rows = [];

  for (let year = 1; year <= p.years; year++) {
    const startValue = value;
    let contrib = 0;
    let interestYear = 0;
    let oopYear = 0;

    for (let m = 0; m < 12; m++) {
      const helocInterest = (heloc * p.helocRate) / 12;
      interestYear += helocInterest;
      oopYear += helocInterest;

      if (smith) {
        const principalB = Math.min(Math.max(payment - (mortB * p.mortgageRate) / 12, 0), mortB);
        mortB -= principalB;
        heloc += principalB;
        value += principalB;
        basis += principalB;
        contrib += principalB;

        const interestA = (mortA * p.mortgageRate) / 12;
        const dueA = payment + helocInterest - interestA;
        const principalA = Math.min(Math.max(dueA, 0), mortA);
        mortA -= principalA;
        surplusA += dueA - principalA; // cash freed once the mortgage is gone
      }
    }

    const base = startValue + contrib / 2;
    const dividends = base * p.dividendYield;
    const growth = base * growthRate;
    value += dividends + growth;
    basis += dividends;

    const withTax = personalTax({
      income: p.income - interestYear,
      eligibleDividends: dividends,
    }).total;
    const benefit = baseTax - withTax; // >0 refund, <0 extra tax bill
    const interestBenefit = baseTax - personalTax({ income: p.income - interestYear }).total;
    cumInterest += interestYear;

    if (benefit >= 0) {
      cumRefund += benefit;
      cumRefundInterest += interestBenefit;
      cumRefundDividends += benefit - interestBenefit;
      if (!p.applyRefund) {
        cashKept += benefit;
      } else if (smith) {
        mortB = Math.max(mortB - benefit, 0);
        heloc += benefit;
        value += benefit;
        basis += benefit;
      } else {
        heloc = Math.max(heloc - benefit, 0);
      }
    } else {
      oopYear += -benefit;
      if (smith) mortA = Math.max(mortA + benefit, 0);
    }
    if (!smith) cumOop += oopYear;

    const liqTax = p.sellAtEnd ? liquidationTax(p.income, value, basis) : 0;
    const portfolioAfterTax = value - liqTax;
    const netAdvantage =
      portfolioAfterTax - heloc - mortB + mortA + cashKept - surplusA - (smith ? 0 : cumOop);

    rows.push({
      year,
      mortgageWith: mortB,
      mortgageWithout: mortA,
      heloc,
      portfolio: value,
      basis,
      interest: interestYear,
      dividends,
      benefit,
      liquidationTax: liqTax,
      portfolioAfterTax,
      netAdvantage,
    });
  }

  const last = rows[rows.length - 1];
  const marginal = marginalRate(p.income);
  return {
    params: p,
    rows,
    final: last,
    upfront,
    cumInterest,
    cumRefund,
    cumRefundInterest,
    cumRefundDividends,
    marginal,
    afterTaxCostRate: p.helocRate * (1 - marginal),
  };
}

/** Net advantage at the horizon for a range of total returns, holding the dividend yield fixed. */
export function returnSensitivity(input, returns) {
  return returns.map((r) => ({
    totalReturn: r,
    netAdvantage: simulate({ ...input, totalReturn: r }).final.netAdvantage,
  }));
}
