// Income-tested federal and Alberta benefits, July 2026 to June 2027 benefit year.
export const BENEFITS = {
  ccb: {
    under6: 8157,
    age6to17: 6883,
    threshold1: 38237,
    threshold2: 82847,
    // Indexed by number of children (1, 2, 3, 4+).
    rate1: [0.07, 0.135, 0.19, 0.23],
    fixed2: [3123, 6022, 8476, 10260],
    rate2: [0.032, 0.057, 0.08, 0.095],
  },
  gst: {
    adult: 445,
    child: 234,
    singleSupplement: 234,
    supplementStart: 11564,
    supplementRate: 0.02,
    reductionStart: 46432,
    reductionRate: 0.05,
  },
  acfb: {
    base: [1529, 2293, 3057, 3821],
    baseStart: 28116,
    baseRate: [0.0805, 0.1207, 0.1609, 0.2011],
    working: [782, 1494, 1920, 2061],
    workingEarnedStart: 2760,
    workingPhaseIn: 0.15,
    workingStart: 47115,
    workingRate: [0.034, 0.0649, 0.0834, 0.0895],
  },
};

const idx = (n) => Math.min(Math.max(n, 1), 4) - 1;

/** Canada child benefit (tax-free). afni: adjusted family net income. */
export function canadaChildBenefit(afni, under6, age6to17) {
  const c = BENEFITS.ccb;
  const kids = under6 + age6to17;
  if (kids <= 0) return 0;
  const max = under6 * c.under6 + age6to17 * c.age6to17;
  const i = idx(kids);
  let reduction = 0;
  if (afni > c.threshold2) reduction = c.fixed2[i] + c.rate2[i] * (afni - c.threshold2);
  else if (afni > c.threshold1) reduction = c.rate1[i] * (afni - c.threshold1);
  return Math.max(max - reduction, 0);
}

/** GST/HST credit (Canada groceries and essentials benefit). children = eligible children under 19. */
export function gstCredit(afni, { couple, children }) {
  const g = BENEFITS.gst;
  let total;
  if (couple) {
    total = 2 * g.adult + children * g.child;
  } else {
    // A single parent's first child is paid at the adult rate.
    total = g.adult + (children > 0 ? g.adult + (children - 1) * g.child : 0);
    const phased = Math.min(Math.max(afni - g.supplementStart, 0) * g.supplementRate, g.singleSupplement);
    total += phased;
  }
  return Math.max(total - Math.max(afni - g.reductionStart, 0) * g.reductionRate, 0);
}

/** Alberta child and family benefit: base component plus working component. */
export function albertaChildFamilyBenefit(afni, earned, children) {
  const a = BENEFITS.acfb;
  if (children <= 0) return { base: 0, working: 0, total: 0 };
  const i = idx(children);
  const base = Math.max(a.base[i] - a.baseRate[i] * Math.max(afni - a.baseStart, 0), 0);
  const phasedIn = Math.min(Math.max(earned - a.workingEarnedStart, 0) * a.workingPhaseIn, a.working[i]);
  const working = Math.max(phasedIn - a.workingRate[i] * Math.max(afni - a.workingStart, 0), 0);
  return { base, working, total: base + working };
}

/**
 * All benefits for one household.
 * netIncome / earnedIncome: the owner's own figures; spouseIncome is assumed to be employment income.
 */
export function householdBenefits({ netIncome, earnedIncome, spouseIncome = 0, couple, under6, age6to17 }) {
  const afni = Math.max(netIncome, 0) + (couple ? Math.max(spouseIncome, 0) : 0);
  const earned = Math.max(earnedIncome, 0) + (couple ? Math.max(spouseIncome, 0) : 0);
  const children = under6 + age6to17;
  const ccb = canadaChildBenefit(afni, under6, age6to17);
  const acfb = albertaChildFamilyBenefit(afni, earned, children).total;
  const gst = gstCredit(afni, { couple, children });
  return { afni, ccb, acfb, gst, total: ccb + acfb + gst };
}
