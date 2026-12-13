# Canada Tax Optimization Considerations

Reference notes for understanding and reducing personal income tax in Canada.

> **Disclaimer:** Educational notes only, not tax or financial advice. Figures are for the **2026 tax year** unless noted and change annually. Verify against [CRA](https://www.canada.ca/en/revenue-agency.html) before acting, and consult a qualified professional.

## Table of Contents

| # | Topic | What it covers |
|---|---|---|
| 1 | [Tax brackets and basics](docs/01-tax-brackets.md) | 2026 federal and Alberta brackets, combined marginal rates, credits vs. deductions, investment income |
| 2 | [RRSP](docs/02-rrsp.md) | Contribution room, withdrawals, HBP/LLP, spousal RRSPs, RRIF |
| 3 | [TFSA](docs/03-tfsa.md) | Room, withdrawals, strategies |
| 4 | [RESP](docs/04-resp.md) | Grants, withdrawals, unused plans |
| 5 | [FHSA](docs/05-fhsa.md) | First Home Savings Account rules and strategies |
| 6 | [Using debt to minimize tax](docs/06-debt-strategies.md) | Interest deductibility, Smith Manoeuvre, leveraged investing |
| 7 | [Account comparison and ordering](docs/07-account-comparison.md) | Registered vs. non-registered, priority order, asset location |
| 8 | [Self-employed and business owners](docs/08-self-employed-business.md) | Expenses, incorporation, salary vs. dividends |
| 9 | [Other strategies](docs/09-other-strategies.md) | Income splitting, credits, investments, retirement, real estate, estate |
| 10 | [Planner assumptions](docs/10-planner-assumptions.md) | How the income structure planner works and what it simplifies |
| 11 | [Debt strategy model](docs/11-debt-strategy-model.md) | How the Smith Manoeuvre / debt strategy planner works and what it simplifies |
| 12 | [Government benefits model](docs/12-benefits-model.md) | How the CCB, Alberta child and family benefit and GST/HST credit are estimated |

## Income Structure Planner

**Live app: https://markderry.github.io/Canada-Tax-Optimization-Considerations/**

Interactive calculators in [`app/`](app) for Alberta (2026):

- **[Income structure planner](https://markderry.github.io/Canada-Tax-Optimization-Considerations/index.html)** (`index.html`): employee vs. sole proprietor vs. owner-managed corporation.
- **[Government benefits planner](https://markderry.github.io/Canada-Tax-Optimization-Considerations/benefits.html)** (`benefits.html`): shows how each income structure changes the Canada child benefit, Alberta child and family benefit and GST/HST credit. See [model notes](docs/12-benefits-model.md).
- **[Debt strategy planner](https://markderry.github.io/Canada-Tax-Optimization-Considerations/debt-strategy.html)** (`debt-strategy.html`): a re-advanceable mortgage or lump-sum non-registered investment loan vs. paying down debt. See [strategy guide](docs/06-debt-strategies.md) and [model notes](docs/11-debt-strategy-model.md).

They run entirely in the browser and are deployed to GitHub Pages by `.github/workflows/pages.yml`.

```
npm test    # tax engine tests
npm start   # serve the planner at http://localhost:8080
```
