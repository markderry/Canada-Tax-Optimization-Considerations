import { simulate, mortgagePayoff, returnSensitivity, DEFAULTS } from './debt-strategy.js';
import { renderLineChart } from './chart.js';

const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;

const NUMERIC = ['income', 'mortgage', 'homeValue', 'loanAmount', 'years'];
const PERCENT = ['mortgageRate', 'helocRate', 'totalReturn', 'dividendYield'];

function readState() {
  const s = { mode: $('mode').value, applyRefund: $('applyRefund').checked, sellAtEnd: $('sellAtEnd').checked };
  for (const k of NUMERIC) s[k] = Math.max(Number($(k).value) || 0, 0);
  for (const k of PERCENT) s[k] = (Number($(k).value) || 0) / 100;
  s.amortYears = Math.max(Number($('amortYears').value) || 1, 1);
  s.years = Math.min(Math.max(Math.round(s.years), 1), 40);
  return s;
}

function writeDefaults() {
  $('mode').value = DEFAULTS.mode;
  $('applyRefund').checked = DEFAULTS.applyRefund;
  $('sellAtEnd').checked = DEFAULTS.sellAtEnd;
  for (const k of [...NUMERIC, 'amortYears']) $(k).value = DEFAULTS[k];
  for (const k of PERCENT) $(k).value = +(DEFAULTS[k] * 100).toFixed(2);
}

function cell(tag, text, className) {
  const c = document.createElement(tag);
  c.textContent = text;
  if (className) c.className = className;
  return c;
}

function fillTable(table, header, rows) {
  const head = document.createElement('thead');
  const hr = document.createElement('tr');
  header.forEach((h) => hr.append(cell('th', h)));
  head.append(hr);
  const body = document.createElement('tbody');
  for (const r of rows) {
    const tr = document.createElement('tr');
    r.forEach((v, i) => tr.append(cell(i === 0 ? 'th' : 'td', v)));
    body.append(tr);
  }
  table.replaceChildren(head, body);
}

const signed = (v) => (v < 0 ? `-${money.format(-v)}` : money.format(v));

function render() {
  const s = readState();
  const smith = s.mode === 'smith';
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.hidden = el.dataset.mode !== s.mode;
  });
  $('refundLabel').textContent = smith
    ? 'Use each tax refund to pay down the mortgage (and re-borrow it to invest)'
    : 'Use each tax refund to pay down the loan';

  const r = simulate(s);
  const f = r.final;
  const payoff = mortgagePayoff(s);
  const verdict = $('verdict');
  verdict.className = `verdict ${f.netAdvantage >= 0 ? 'good' : 'bad'}`;
  verdict.textContent =
    f.netAdvantage >= 0
      ? `After ${s.years} years the strategy finishes ${money.format(f.netAdvantage)} ahead of ${smith ? 'paying down the mortgage' : 'not borrowing'}, if returns match your assumption.`
      : `After ${s.years} years the strategy finishes ${money.format(-f.netAdvantage)} behind ${smith ? 'paying down the mortgage' : 'not borrowing'} at this return.`;

  fillTable($('summary'), ['Measure', 'Value'], [
    ['Marginal tax rate on the interest deduction', pct(r.marginal)],
    ...(smith ? [['Borrowed up front against home equity', money.format(r.upfront)]] : []),
    ['HELOC / loan rate after tax', pct(r.afterTaxCostRate, 2)],
    ['Total interest deducted', money.format(r.cumInterest)],
    ['Tax refunds from interest deductions', money.format(r.cumRefundInterest)],
    ['Tax refunds from dividends (net of tax on them)', money.format(r.cumRefundDividends)],
    ['Total tax refunds', money.format(r.cumRefund)],
    ['Portfolio value at end', money.format(f.portfolio)],
    ...(s.sellAtEnd
      ? [['Tax if sold in final year', money.format(f.liquidationTax)]]
      : [['Yearly dividend income from the portfolio (final year)', money.format(f.dividends)]]),
    ['HELOC / loan balance', money.format(f.heloc)],
    ...(smith
      ? [
          ['Mortgage paid off in (with strategy)', `${payoff.payoffYears.toFixed(1)} years`],
          [`Time removed from your ${s.amortYears}-year amortization`, `${payoff.yearsRemoved.toFixed(1)} years`],
        ]
      : []),
    ['Net advantage at end', signed(f.netAdvantage)],
  ]);

  const series = [
    { label: 'Net advantage', color: '#1a7f37', points: r.rows.map((x) => ({ x: x.year, y: x.netAdvantage })) },
    { label: 'Portfolio value', color: '#0969da', points: r.rows.map((x) => ({ x: x.year, y: x.portfolio })) },
    { label: 'HELOC / loan balance', color: '#bf8700', points: r.rows.map((x) => ({ x: x.year, y: x.heloc })) },
  ];
  renderLineChart($('chart'), series, { percent: false, xLabel: 'Years', xFormat: (x) => `${Math.round(x)}` });
  $('legend').replaceChildren(
    ...series.map((x) => {
      const li = document.createElement('li');
      const dot = document.createElement('i');
      dot.style.background = x.color;
      li.append(dot, x.label);
      return li;
    }),
  );

  const returns = [-0.02, 0, 0.03, 0.05, 0.07, 0.09, 0.12];
  fillTable(
    $('sensitivity'),
    ['Total return', ...returns.map((x) => pct(x, 0))],
    [['Net advantage', ...returnSensitivity(s, returns).map((x) => signed(x.netAdvantage))]],
  );

  fillTable(
    $('yearly'),
    ['Year', 'Interest deducted', 'Dividends', 'Tax benefit', 'HELOC / loan', 'Mortgage', 'Portfolio', 'Net advantage'],
    r.rows.map((x) => [
      String(x.year),
      money.format(x.interest),
      money.format(x.dividends),
      signed(x.benefit),
      money.format(x.heloc),
      smith ? money.format(x.mortgageWith) : '–',
      money.format(x.portfolio),
      signed(x.netAdvantage),
    ]),
  );
}

writeDefaults();
$('inputs').addEventListener('input', render);
render();
