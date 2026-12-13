import { compareAll } from './engine.js';
import { householdBenefits } from './benefits.js';
import { renderLineChart } from './chart.js';

const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const compactMoney = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', notation: 'compact', maximumFractionDigits: 1 });
const pct = (v) => `${(v * 100).toFixed(1)}%`;

function readState() {
  const n = (id, max) => Math.min(Math.max(Math.round(Number($(id).value) || 0), 0), max);
  return {
    pool: Math.max(Number($('pool').value) || 0, 0),
    salary: Math.max(Number($('salary').value) || 0, 0),
    payout: (Number($('payout').value) || 0) / 100,
    ei: $('ei').checked,
    couple: $('couple').value === '1',
    spouse: Math.max(Number($('spouse').value) || 0, 0),
    under6: n('under6', 8),
    age6to17: n('age6to17', 8),
  };
}

function cell(tag, text, className) {
  const c = document.createElement(tag);
  c.textContent = text;
  if (className) c.className = className;
  return c;
}

function render() {
  const s = readState();
  $('payoutOut').textContent = Math.round(s.payout * 100);
  $('spouse').disabled = !s.couple;

  const results = compareAll(s.pool, { customSalary: s.salary, payout: s.payout, eiInsurable: s.ei }).map((r) => {
    const b = householdBenefits({
      netIncome: r.netIncome,
      earnedIncome: r.earnedIncome,
      spouseIncome: s.spouse,
      couple: s.couple,
      under6: s.under6,
      age6to17: s.age6to17,
    });
    return { ...r, b, withBenefits: r.afterTaxValue + b.total };
  });
  const best = results.reduce((a, c) => (c.withBenefits > a.withBenefits ? c : a));

  const rows = [
    ['Adjusted family net income', (r) => money.format(r.b.afni)],
    ['Canada child benefit', (r) => money.format(r.b.ccb)],
    ['Alberta child and family benefit', (r) => money.format(r.b.acfb)],
    ['GST/HST credit', (r) => money.format(r.b.gst)],
    ['Total benefits', (r) => money.format(r.b.total), 'total'],
    ['After-tax value (from income planner)', (r) => money.format(r.afterTaxValue)],
    ['After-tax value + benefits', (r) => money.format(r.withBenefits), 'total'],
    ['Tax rate net of benefits', (r) => (s.pool > 0 ? pct((r.totalTax + r.deferredTax - r.b.total) / s.pool) : '-')],
  ];

  const head = document.createElement('thead');
  const hr = document.createElement('tr');
  hr.append(cell('th', ''));
  for (const r of results) hr.append(cell('th', r.name, r === best ? 'best' : ''));
  head.append(hr);
  const body = document.createElement('tbody');
  for (const [label, fn, cls] of rows) {
    const tr = document.createElement('tr');
    if (cls) tr.className = cls;
    tr.append(cell('th', label));
    for (const r of results) tr.append(cell('td', fn(r), r === best ? 'best' : ''));
    body.append(tr);
  }
  $('results').replaceChildren(head, body);

  drawChart(s);
}

function drawChart(s) {
  const parts = [
    ['Canada child benefit', '#1f6feb', (b) => b.ccb],
    ['Alberta child and family benefit', '#2da44e', (b) => b.acfb],
    ['GST/HST credit', '#bf8700', (b) => b.gst],
    ['Total', '#24292f', (b) => b.total],
  ];
  const xs = [];
  for (let x = 0; x <= 200000; x += 2500) xs.push(x);
  const series = parts.map(([label, color, pick]) => ({
    label,
    color,
    points: xs.map((x) => ({
      x,
      y: pick(householdBenefits({
        netIncome: x,
        earnedIncome: x,
        spouseIncome: 0,
        couple: s.couple,
        under6: s.under6,
        age6to17: s.age6to17,
      })),
    })),
  }));
  renderLineChart($('chart'), series, {
    percent: false,
    xLabel: 'Family net income',
    xFormat: (x) => `$${Math.round(x / 1000)}k`,
    yFormat: (y) => compactMoney.format(y),
  });
  $('legend').replaceChildren(
    ...series.map((x) => {
      const li = document.createElement('li');
      const dot = document.createElement('i');
      dot.style.background = x.color;
      li.append(dot, x.label);
      return li;
    }),
  );
}

$('inputs').addEventListener('input', render);
render();
