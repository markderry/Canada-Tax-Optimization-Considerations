import { FEDERAL, ALBERTA, CPP, EI, CORPORATE, DIVIDENDS, RRSP } from './taxdata.js';

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const round2 = (v) => Math.round(v * 100) / 100;

export function bracketTax(income, brackets) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (income <= lower) break;
    tax += (Math.min(income, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

export function federalBasicPersonalAmount(netIncome) {
  const { bpaMax, bpaMin, bpaPhaseStart, bpaPhaseEnd } = FEDERAL;
  if (netIncome <= bpaPhaseStart) return bpaMax;
  if (netIncome >= bpaPhaseEnd) return bpaMin;
  const share = (netIncome - bpaPhaseStart) / (bpaPhaseEnd - bpaPhaseStart);
  return bpaMax - (bpaMax - bpaMin) * share;
}

// Employee-side CPP on earnings. Employer pays the same amounts.
export function cppOnEarnings(earnings) {
  const pensionable = Math.max(clamp(earnings, 0, CPP.ympe) - CPP.exemption, 0);
  const base = pensionable * CPP.baseRate;
  const enhanced = pensionable * CPP.enhancedRate;
  const cpp2 = clamp(earnings - CPP.ympe, 0, CPP.yampe - CPP.ympe) * CPP.cpp2Rate;
  return { base, enhanced, cpp2, total: base + enhanced + cpp2 };
}

export function eiOnEarnings(earnings) {
  return Math.min(Math.max(earnings, 0), EI.maxInsurable) * EI.rate;
}

/**
 * Personal federal + Alberta income tax.
 * income: employment / self-employment income before deductions.
 * eligibleDividends / nonEligibleDividends: cash dividends received.
 * deductions: CPP enhanced/CPP2 etc. reducing taxable income.
 * creditable: amounts that earn the base credit rate (CPP base, EI premiums, employment amount).
 */
export function personalTax({
  income = 0,
  eligibleDividends = 0,
  nonEligibleDividends = 0,
  deductions = 0,
  creditable = 0,
}) {
  const grossEligible = eligibleDividends * (1 + DIVIDENDS.eligible.grossUp);
  const grossNonEligible = nonEligibleDividends * (1 + DIVIDENDS.nonEligible.grossUp);
  const taxable = Math.max(income + grossEligible + grossNonEligible - deductions, 0);

  const fedCredits =
    FEDERAL.creditRate * (federalBasicPersonalAmount(taxable) + creditable) +
    grossEligible * DIVIDENDS.eligible.federalCredit +
    grossNonEligible * DIVIDENDS.nonEligible.federalCredit;
  const abCredits =
    ALBERTA.creditRate * (ALBERTA.bpa + creditable) +
    grossEligible * DIVIDENDS.eligible.albertaCredit +
    grossNonEligible * DIVIDENDS.nonEligible.albertaCredit;

  const federal = Math.max(bracketTax(taxable, FEDERAL.brackets) - fedCredits, 0);
  const alberta = Math.max(bracketTax(taxable, ALBERTA.brackets) - abCredits, 0);
  return { taxable, federal, alberta, total: federal + alberta };
}

export function corporateTax(taxableIncome) {
  const income = Math.max(taxableIncome, 0);
  const small = Math.min(income, CORPORATE.smallBusinessLimit);
  const general = income - small;
  const smallRate = CORPORATE.federalSmall + CORPORATE.albertaSmall;
  const generalRate = CORPORATE.federalGeneral + CORPORATE.albertaGeneral;
  const smallTax = small * smallRate;
  const generalTax = general * generalRate;
  return {
    small,
    general,
    tax: smallTax + generalTax,
    afterTaxSmall: small - smallTax,
    afterTaxGeneral: general - generalTax,
  };
}

const rrspRoom = (earned) => Math.min(Math.max(earned, 0) * RRSP.rate, RRSP.maxRoom);

function finish(name, pool, parts) {
  const payroll = parts.payroll || 0;
  const corp = parts.corporateTax || 0;
  const personal = parts.personalTax;
  const totalTax = corp + payroll + personal;
  const deferredTax = parts.deferredTax || 0;
  return {
    name,
    pool,
    salary: parts.salary || 0,
    dividends: parts.dividends || 0,
    corporateTax: corp,
    personalTax: personal,
    payrollTax: payroll,
    totalTax,
    deferredTax,
    effectiveRate: pool > 0 ? (totalTax + deferredTax) / pool : 0,
    netCash: parts.netCash,
    retained: parts.retained || 0,
    afterTaxValue: parts.netCash + (parts.retained || 0) - deferredTax,
    netIncome: parts.netIncome || 0,
    earnedIncome: parts.earned || 0,
    rrspRoom: rrspRoom(parts.earned || 0),
    note: parts.note || '',
  };
}

/** Salary that costs the employer `pool` including employer CPP (and EI). */
function salaryForCost(pool, { ei }) {
  const cost = (s) => s + cppOnEarnings(s).total + (ei ? eiOnEarnings(s) * EI.employerMultiple : 0);
  let lo = 0;
  let hi = Math.max(pool, 0);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cost(mid) > pool) hi = mid;
    else lo = mid;
  }
  return lo;
}

export function employee(pool) {
  const salary = salaryForCost(pool, { ei: true });
  const cpp = cppOnEarnings(salary);
  const ei = eiOnEarnings(salary);
  const tax = personalTax({
    income: salary,
    deductions: cpp.enhanced + cpp.cpp2,
    creditable: cpp.base + ei + Math.min(FEDERAL.canadaEmploymentAmount, salary),
  });
  const payroll = cpp.total * 2 + ei * (1 + EI.employerMultiple);
  return finish('Employee', pool, {
    salary,
    personalTax: tax.total,
    payroll,
    netCash: salary - cpp.total - ei - tax.total,
    netIncome: salary - cpp.enhanced - cpp.cpp2,
    earned: salary,
    note: 'Employer cost is the budget; salary is reduced by employer CPP/EI.',
  });
}

export function soleProprietor(pool) {
  const cpp = cppOnEarnings(pool);
  const total = cpp.total * 2;
  const tax = personalTax({
    income: pool,
    deductions: total - cpp.base,
    creditable: cpp.base,
  });
  return finish('Sole proprietor', pool, {
    salary: pool,
    personalTax: tax.total,
    payroll: total,
    netCash: pool - total - tax.total,
    netIncome: pool - (total - cpp.base),
    earned: pool,
    note: 'Pays both halves of CPP; no EI unless opted in.',
  });
}

/**
 * Owner-managed corporation (CCPC, Alberta).
 * salary: owner salary (capped to what the corporation can afford).
 * payout: share (0-1) of after-tax corporate profit paid as dividends.
 */
export function corporation(pool, { salary = 0, payout = 1, eiInsurable = false, label } = {}) {
  const maxSalary = salaryForCost(pool, { ei: eiInsurable });
  const w = clamp(salary, 0, maxSalary);
  const cpp = cppOnEarnings(w);
  const eiEmployee = eiInsurable ? eiOnEarnings(w) : 0;
  const eiEmployer = eiEmployee * EI.employerMultiple;
  const deductible = w + cpp.total + eiEmployer;
  const corp = corporateTax(pool - deductible);
  const afterTax = corp.afterTaxSmall + corp.afterTaxGeneral;
  const dividends = afterTax * clamp(payout, 0, 1);

  // Dividends are treated as non-eligible up to the after-tax small-business income, eligible beyond.
  const nonEligible = Math.min(dividends, corp.afterTaxSmall);
  const eligible = dividends - nonEligible;

  const taxOn = (div) => {
    const ne = Math.min(div, corp.afterTaxSmall);
    return personalTax({
      income: w,
      eligibleDividends: div - ne,
      nonEligibleDividends: ne,
      deductions: cpp.enhanced + cpp.cpp2,
      creditable: cpp.base + eiEmployee + (w > 0 ? Math.min(FEDERAL.canadaEmploymentAmount, w) : 0),
    });
  };
  const tax = taxOn(dividends);
  // Personal tax that would be due if the retained profit were also paid out this year.
  const deferredTax = Math.max(taxOn(afterTax).total - tax.total, 0);
  const payroll = cpp.total * 2 + eiEmployee + eiEmployer;
  return finish(label || 'Corporation', pool, {
    salary: w,
    dividends,
    corporateTax: corp.tax,
    personalTax: tax.total,
    payroll,
    netCash: w - cpp.total - eiEmployee + dividends - tax.total,
    retained: afterTax - dividends,
    deferredTax,
    netIncome:
      w - cpp.enhanced - cpp.cpp2 + eligible * (1 + DIVIDENDS.eligible.grossUp) + nonEligible * (1 + DIVIDENDS.nonEligible.grossUp),
    earned: w,
    note: 'Retained profit is taxed personally only when paid out; the deferred tax is an estimate.',
  });
}

export function corporationOptimized(pool, { payout = 1, eiInsurable = false } = {}) {
  const maxSalary = salaryForCost(pool, { ei: eiInsurable });
  const score = (s) => {
    const r = corporation(pool, { salary: s, payout, eiInsurable });
    return r.afterTaxValue;
  };
  let best = 0;
  let bestScore = -Infinity;
  const coarse = Math.max(maxSalary / 400, 1);
  for (let s = 0; s <= maxSalary + 1e-9; s += coarse) {
    const v = score(s);
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  const lo = Math.max(best - coarse, 0);
  const hi = Math.min(best + coarse, maxSalary);
  for (let s = lo; s <= hi + 1e-9; s += Math.max(coarse / 25, 1)) {
    const v = score(s);
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  return corporation(pool, {
    salary: best,
    payout,
    eiInsurable,
    label: 'Corp: tax-minimizing salary',
  });
}

export function compareAll(pool, { customSalary = 0, payout = 1, eiInsurable = false } = {}) {
  return [
    employee(pool),
    soleProprietor(pool),
    corporation(pool, { salary: 0, payout, eiInsurable, label: 'Corp: dividends only' }),
    corporation(pool, { salary: CPP.ympe, payout, eiInsurable, label: 'Corp: salary at YMPE + dividends' }),
    corporation(pool, { salary: customSalary, payout, eiInsurable, label: 'Corp: custom salary' }),
    corporationOptimized(pool, { payout, eiInsurable }),
  ];
}

export { round2 };
