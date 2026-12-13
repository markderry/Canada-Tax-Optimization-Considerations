import { compareAll, employee, soleProprietor, corporation, corporationOptimized } from './engine.js';
import { renderLineChart } from './chart.js';

const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const pct = (v) => `${(v * 100).toFixed(1)}%`;
const STORE_KEY = 'tax-planner-scenarios-v1';
const COLORS = ['#0969da', '#bf8700', '#1a7f37', '#8250df'];

const inputs = { pool: $('pool'), salary: $('salary'), payout: $('payout'), ei: $('ei') };

function readState() {
  return {
    pool: Math.max(Number(inputs.pool.value) || 0, 0),
    salary: Math.max(Number(inputs.salary.value) || 0, 0),
    payout: Math.min(Math.max(Number(inputs.payout.value) || 0, 0), 100) / 100,
    ei: inputs.ei.checked,
  };
}

function writeState(s) {
  inputs.pool.value = s.pool;
  inputs.salary.value = s.salary;
  inputs.payout.value = Math.round(s.payout * 100);
  inputs.ei.checked = !!s.ei;
  $('payoutOut').textContent = Math.round(s.payout * 100);
}

function opts(s) {
  return { customSalary: s.salary, payout: s.payout, eiInsurable: s.ei };
}

function cell(tag, text, className) {
  const c = document.createElement(tag);
  c.textContent = text;
  if (className) c.className = className;
  return c;
}

const ROWS = [
  ['Owner salary', (r) => money.format(r.salary)],
  ['Dividends paid', (r) => money.format(r.dividends)],
  ['Corporate tax', (r) => money.format(r.corporateTax)],
  ['Personal income tax', (r) => money.format(r.personalTax)],
  ['CPP / EI (employee + employer)', (r) => money.format(r.payrollTax)],
  ['Total tax this year', (r) => money.format(r.totalTax), 'total'],
  ['Net cash to you', (r) => money.format(r.netCash), 'total'],
  ['Retained in corporation (pre-tax)', (r) => money.format(r.retained)],
  ['Deferred personal tax on retained (est.)', (r) => money.format(r.deferredTax)],
  ['Total tax rate incl. deferred tax', (r) => pct(r.effectiveRate)],
  ['After-tax value (net cash + retained - deferred tax)', (r) => money.format(r.afterTaxValue), 'total'],
  ['RRSP room created (18% of salary)', (r) => money.format(r.rrspRoom)],
];

function renderResults(results) {
  const best = results.reduce((a, b) => (b.afterTaxValue > a.afterTaxValue ? b : a));
  const table = $('results');
  const head = document.createElement('thead');
  const hr = document.createElement('tr');
  hr.append(cell('th', ''));
  for (const r of results) hr.append(cell('th', r.name, r === best ? 'best' : ''));
  head.append(hr);

  const body = document.createElement('tbody');
  for (const [label, fn, cls] of ROWS) {
    const tr = document.createElement('tr');
    if (cls) tr.className = cls;
    tr.append(cell('th', label));
    for (const r of results) tr.append(cell('td', fn(r), r === best ? 'best' : ''));
    body.append(tr);
  }
  table.replaceChildren(head, body);
}

function renderChart(s) {
  const strategies = [
    ['Employee', (p) => employee(p)],
    ['Sole proprietor', (p) => soleProprietor(p)],
    ['Corp: dividends only', (p) => corporation(p, { salary: 0, payout: s.payout, eiInsurable: s.ei })],
    ['Corp: tax-minimizing salary', (p) => corporationOptimized(p, { payout: s.payout, eiInsurable: s.ei })],
  ];
  const max = Math.max(500000, Math.ceil((s.pool * 1.2) / 50000) * 50000);
  const step = max / 50;
  const series = strategies.map(([label, fn], i) => ({
    label,
    color: COLORS[i],
    points: Array.from({ length: 51 }, (_, k) => {
      const x = k * step;
      return { x, y: x > 0 ? fn(x).effectiveRate : 0 };
    }),
  }));
  renderLineChart($('chart'), series, { marker: s.pool });
  $('legend').replaceChildren(
    ...series.map((x) => {
      const li = document.createElement('li');
      const swatch = document.createElement('i');
      swatch.style.background = x.color;
      li.append(swatch, document.createTextNode(x.label));
      return li;
    }),
  );
}

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch {
    return [];
  }
}

function storeSaved(list) {
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
}

function renderSaved() {
  const list = loadSaved();
  const table = $('saved');
  if (!list.length) {
    const p = document.createElement('tbody');
    const tr = document.createElement('tr');
    tr.append(cell('td', 'No saved scenarios yet.'));
    p.append(tr);
    table.replaceChildren(p);
    return;
  }
  const names = compareAll(0).map((r) => r.name);
  const head = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const h of ['Scenario', 'Income', ...names, '']) hr.append(cell('th', h));
  head.append(hr);
  const body = document.createElement('tbody');
  list.forEach((sc, idx) => {
    const results = compareAll(sc.pool, opts(sc));
    const top = Math.max(...results.map((r) => r.afterTaxValue));
    const tr = document.createElement('tr');
    tr.append(cell('th', sc.name), cell('td', money.format(sc.pool)));
    for (const r of results) tr.append(cell('td', money.format(r.netCash), r.afterTaxValue === top ? 'best' : ''));
    const actions = document.createElement('td');
    const load = cell('button', 'Load', 'link');
    load.type = 'button';
    load.addEventListener('click', () => {
      writeState(sc);
      update();
    });
    const del = cell('button', 'Delete', 'link');
    del.type = 'button';
    del.addEventListener('click', () => {
      storeSaved(loadSaved().filter((_, i) => i !== idx));
      renderSaved();
    });
    actions.append(load, del);
    tr.append(actions);
    body.append(tr);
  });
  table.replaceChildren(head, body);
}

function update() {
  const s = readState();
  $('payoutOut').textContent = Math.round(s.payout * 100);
  renderResults(compareAll(s.pool, opts(s)));
  renderChart(s);
  const params = new URLSearchParams({ pool: s.pool, salary: s.salary, payout: Math.round(s.payout * 100), ei: s.ei ? 1 : 0 });
  history.replaceState(null, '', `#${params}`);
}

function stateFromHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('pool')) return null;
  return {
    pool: Number(p.get('pool')) || 0,
    salary: Number(p.get('salary')) || 0,
    payout: (Number(p.get('payout') ?? 100) || 0) / 100,
    ei: p.get('ei') === '1',
  };
}

for (const input of Object.values(inputs)) input.addEventListener('input', update);

$('save').addEventListener('click', () => {
  const s = readState();
  const name = $('scenarioName').value.trim() || `Scenario ${loadSaved().length + 1}`;
  storeSaved([...loadSaved(), { name, ...s }]);
  $('scenarioName').value = '';
  renderSaved();
});

$('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('share').textContent = 'Link copied';
  } catch {
    $('share').textContent = 'Copy the address bar URL';
  }
  setTimeout(() => ($('share').textContent = 'Copy share link'), 2000);
});

const initial = stateFromHash();
if (initial) writeState(initial);
update();
renderSaved();
