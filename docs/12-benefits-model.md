# Government benefits model

The Government Benefits Planner (`app/benefits.html`) estimates three income-tested, tax-free benefits for each income structure in the Income Structure Planner. Amounts are for the **July 2026 to June 2027** benefit year (based on 2025 income) and are used as a proxy for 2026 income, because the following year's amounts are not yet published. Verify against CRA before relying on them.

## Benefits modelled

| Benefit | Max (2026-27) | Reduction |
|---|---|---|
| Canada child benefit (CCB) | $8,157 per child under 6; $6,883 per child 6 to 17 | Starts at adjusted family net income (AFNI) of $38,237. 7% / 13.5% / 19% / 23% for 1 / 2 / 3 / 4+ children up to $82,847, then $3,123 / $6,022 / $8,476 / $10,260 plus 3.2% / 5.7% / 8% / 9.5% above $82,847 |
| Alberta child and family benefit (ACFB) | Base $1,529 (1st child) + $764 each for 2nd to 4th; working component up to $782 / $1,494 / $1,920 / $2,061 | Base reduced 8.05% / 12.07% / 16.09% / 20.11% above $28,116. Working component phases in at 15% of earned income above $2,760 and is reduced 3.4% / 6.49% / 8.34% / 8.95% above $47,115 |
| GST/HST credit (Canada groceries and essentials benefit) | $445 per adult, $445 for a single parent's first child, $234 per other child, $234 single supplement | Single supplement phases in at 2% above $11,564. Whole credit reduced 5% above $46,432 |

CCB amounts and rates are from the CRA CCB page. ACFB dollar amounts are from the CRA Alberta page; the ACFB rates and GST/HST credit thresholds come from third-party calculators and were checked only for consistency with the CRA dollar amounts, so treat them as unverified.

## What counts as income

Benefits use adjusted family net income (line 23600 of both spouses). For each structure the planner uses:

- **Employee:** salary less the enhanced CPP and CPP2 deductions.
- **Sole proprietor:** net business income less the employer half of CPP and enhanced CPP.
- **Corporation:** owner salary (less the enhanced CPP deductions) plus **grossed-up** dividends. Profit retained in the corporation is **not** income, so retaining profit can preserve benefits. Dividends count at 115% (non-eligible) or 138% (eligible) of the cash paid.

The spouse's net income is assumed to be employment income (it counts for the ACFB working component).

## Simplifications

- Children are entered by age band (under 6, 6 to 17). All entered children count toward the GST/HST credit; 18-year-olds (eligible for that credit but not the CCB) are not modelled.
- No disability supplements, shared custody, Canada workers benefit, Alberta seniors programs, or provincial/federal credit clawbacks other than the above.
- The tax effect of the benefits is not circular: the planner adds benefits to the after-tax value from the income planner.
- Deferred personal tax on retained profit (see [planner assumptions](10-planner-assumptions.md)) is still subtracted, but retained profit is excluded from AFNI, which favours low-payout corporations. Benefits are only realised if the retained profit stays unpaid in the benefit year.
