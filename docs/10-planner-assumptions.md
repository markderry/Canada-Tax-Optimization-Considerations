# Income Structure Planner: Assumptions

The planner in [`app/`](../app) compares after-tax results for an **employee**, a **sole proprietor** and an **owner-managed corporation** in **Alberta for the 2026 tax year**. It is an educational estimate, not tax advice.

Run it locally with `npm start` (serves `app/` on http://localhost:8080) and test the engine with `npm test`. Pushes to `main` that touch `app/` deploy to GitHub Pages through `.github/workflows/pages.yml` (enable **Settings → Pages → Source: GitHub Actions** once).

## How the scenarios are compared
All structures start from the same pre-tax pool of money:

| Structure | What the pool means | Treatment |
|---|---|---|
| Employee | Total cost to the employer | Salary is solved so salary + employer CPP + employer EI equals the pool. Employee CPP/EI and personal tax apply. |
| Sole proprietor | Net business income | Pays both halves of CPP (half is a deduction, half a credit); no EI. |
| Corporation | Profit before owner pay | Owner salary (deductible, with employer CPP) plus dividends from after-tax profit. Several salary strategies are shown, including a tax-minimizing search. |

Results show net cash, **retained corporate cash**, total tax this year and an estimate of the **deferred personal tax** on retained cash (the extra tax if it were also paid out as dividends this year). Net + retained + total tax always equals the pool. The tax rate and the highlighted best column use the after-tax value (net cash + retained - deferred tax), so a payout below 100% shows deferral, not savings.

## 2026 inputs
- **Federal brackets and credits:** 14% / 20.5% / 26% / 29% / 33%, basic personal amount $16,452 phasing to $14,829 (CRA).
- **Alberta:** brackets 8% to $61,200 up to 15% over $370,220; basic personal amount $22,769; credit rate 8%.
- **CPP:** 5.95% employee (4.95% base credit + 1% enhanced deduction) on $3,500–$74,600; CPP2 4% to $85,000; self-employed pay both halves.
- **EI:** 1.63% to $68,900 (employer 1.4×). Owners of more than 40% of the shares are normally not insurable, so it is off by default.
- **Corporate:** CCPC small business rate 11% (9% federal + 2% Alberta) on the first $500,000, 23% above.
- **Dividends:** eligible gross-up 38% (federal credit 15.0198%, Alberta 8.12%); non-eligible gross-up 15% (federal 9.0301%, Alberta 2.18%), applied to the grossed-up amount.
- **RRSP room created:** 18% of salary, capped at $33,810 (informational).

## Simplifications
- Dividends are treated as **non-eligible** up to the after-tax small-business income and **eligible** beyond that (no GRIP/RDTOH tracking).
- No **passive-income grind** of the small business limit, no associated corporations, no AMT, and no benefit clawbacks (OAS, CCB, etc.).
- No other income, deductions (RRSP, FHSA, expenses), spouse, or dependants. Personal credits are limited to the basic personal amount, Canada employment amount (employees and owner salary), and CPP/EI.
- Corporate and personal tax are calculated on a single year; CPP pension earned and RRSP room are not valued in dollars.
- **TOSI** and income splitting with family members are not modelled (see [self-employed and business owners](08-self-employed-business.md#tax-on-split-income-tosi)).
- Rates should be re-checked every January; edit `app/js/taxdata.js`.
