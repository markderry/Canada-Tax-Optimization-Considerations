# Smith Manoeuvre and Investment Loan Model

The [debt strategy planner](../app/debt-strategy.html) compares leveraging with paying down debt, using Alberta 2026 tax rates. The same personal tax engine as the [income structure planner](10-planner-assumptions.md) calculates the tax. This is an educational model, not tax advice.

## What it compares

**Smith Manoeuvre (re-advanceable mortgage).** Each month, the principal repaid on the mortgage is re-borrowed from the HELOC and invested in a non-registered account. The mortgage total stays the same, but the debt gradually shifts from non-deductible mortgage debt to deductible HELOC debt. The HELOC interest is deducted against all income.

If the home value leaves equity beyond the mortgage, that equity is also borrowed on day one and invested: the HELOC is sized so mortgage plus HELOC reaches 80% of the home value, with the HELOC alone capped at 65%. Set the home value so that 80% of it equals the mortgage to switch this off.

The planner compares this with a mortgage-only path that makes the same payments and also puts every extra dollar the strategy spends (HELOC interest and any tax bill) towards the mortgage. Once that mortgage is paid off, the freed-up cash is counted as saved.

**Lump-sum investment loan.** Borrow once, invest, deduct the interest. The comparison is with not borrowing, where the interest paid and any net tax bill are counted as cash lost.

## Net advantage

```
net advantage = portfolio after tax (as if sold that year)
              - HELOC / loan balance
              - mortgage balance (with the strategy)
              + mortgage balance (without the strategy)
              + refunds kept as cash
              - cash the mortgage-only path saves after payoff
              - cumulative out-of-pocket cost (loan mode)
```

Positive means leverage beat the alternative.

## Tax treatment

- **Interest** is deducted from income each year. The saving is the difference in total tax with and without the deduction, so it reflects the marginal rate on your income, not a flat rate.
- **Dividends** are eligible dividends (38% gross-up, federal and Alberta dividend tax credits), reinvested in full. The tax on them is part of the yearly refund or bill.
- **Selling is optional.** Unchecking "Sell the portfolio in the final year" drops the sale tax from net advantage (the deferred tax on unrealized gains is ignored) and shows the final-year dividend income instead.
- **Capital growth** is unrealized until the portfolio is sold. The planner applies the 50% inclusion rate to the gain in a single tax year, on top of your income, which is the conservative case for a large portfolio.
- **Refunds** are applied to the mortgage and re-borrowed (Smith) or to the loan (loan mode). A negative result in a year is a tax bill paid from cash.
- **Break-even:** the after-tax cost of borrowing is `rate x (1 - marginal rate)`. The portfolio has to beat this after its own tax.

## Simplifications

- Constant income, fixed rates and a constant return. Real returns vary a lot, so check the "What if returns are different?" table.
- Interest is paid from cash flow, not added to the HELOC.
- Dividends and growth are credited at the end of each year on the average balance.
- No fees, inflation, home-price changes, margin calls, HELOC limits (a re-advanceable HELOC is limited to 65% of the home value) or interest-rate changes.
- Capital losses have no tax benefit in the model, and income-tested benefits are not affected.
- Interest is assumed deductible because the borrowed money is used to earn income. CRA requires a reasonable expectation of income, direct tracing and records. A growth-only investment may not qualify.

See [debt strategies](06-debt-strategies.md) for the rules and risks in plain terms.
