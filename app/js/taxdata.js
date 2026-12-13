// 2026 tax-year constants (federal + Alberta). Sources: CRA indexation and rates pages,
// CPP/EI 2026 announcements, Alberta corporate rates. Update annually.
export const YEAR = 2026;

export const FEDERAL = {
  brackets: [
    [58523, 0.14],
    [117045, 0.205],
    [181440, 0.26],
    [258482, 0.29],
    [Infinity, 0.33],
  ],
  creditRate: 0.14,
  bpaMax: 16452,
  bpaMin: 14829,
  bpaPhaseStart: 181440,
  bpaPhaseEnd: 258482,
  canadaEmploymentAmount: 1501,
};

export const ALBERTA = {
  brackets: [
    [61200, 0.08],
    [154259, 0.10],
    [185111, 0.12],
    [246813, 0.13],
    [370220, 0.14],
    [Infinity, 0.15],
  ],
  creditRate: 0.08,
  bpa: 22769,
};

export const CPP = {
  exemption: 3500,
  ympe: 74600,
  yampe: 85000,
  baseRate: 0.0495, // employee share of the base portion (credit eligible)
  enhancedRate: 0.01, // employee share of the enhanced portion (deductible)
  cpp2Rate: 0.04,
};

export const EI = {
  rate: 0.0163,
  maxInsurable: 68900,
  employerMultiple: 1.4,
};

export const CORPORATE = {
  smallBusinessLimit: 500000,
  federalSmall: 0.09,
  federalGeneral: 0.15,
  albertaSmall: 0.02,
  albertaGeneral: 0.08,
};

export const DIVIDENDS = {
  eligible: { grossUp: 0.38, federalCredit: 0.150198, albertaCredit: 0.0812 },
  nonEligible: { grossUp: 0.15, federalCredit: 0.090301, albertaCredit: 0.0218 },
};

export const RRSP = { rate: 0.18, maxRoom: 33810 };
