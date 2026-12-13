const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * series: [{ label, color, points: [{x, y}] }], y in 0-1 (rate).
 * marker: optional x value to highlight with a vertical line.
 */
const niceStep = (v) => {
  const pow = 10 ** Math.floor(Math.log10(v));
  const f = v / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
};

export function renderLineChart(
  container,
  series,
  {
    marker,
    xLabel = 'Pre-tax income',
    percent = true,
    xFormat = (x) => `$${Math.round(x / 1000)}k`,
    yFormat = (y) => (percent ? `${Math.round(y * 100)}%` : `${y < 0 ? '-' : ''}$${Math.abs(Math.round(y / 1000))}k`),
  } = {},
) {
  const W = 760;
  const H = 360;
  const m = { top: 16, right: 30, bottom: 44, left: 52 };
  const xs = series.flatMap((s) => s.points.map((p) => p.x));
  const ys = series.flatMap((s) => s.points.map((p) => p.y));
  const xMax = Math.max(...xs);
  const hi = Math.max(...ys, percent ? 0.1 : 1);
  const lo = percent ? 0 : Math.min(...ys, 0);
  const step = percent ? 0 : niceStep((hi - lo) / 5);
  const yMax = percent ? Math.max(Math.ceil(hi * 10) / 10, 0.1) : Math.ceil(hi / step) * step;
  const yMin = percent ? 0 : Math.floor(lo / step) * step;
  const yTicks = percent ? 5 : Math.round((yMax - yMin) / step);
  const sx = (x) => m.left + (x / xMax) * (W - m.left - m.right);
  const sy = (y) => H - m.bottom - ((y - yMin) / (yMax - yMin)) * (H - m.top - m.bottom);

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'presentation' });

  for (let i = 0; i <= yTicks; i++) {
    const y = yMin + ((yMax - yMin) / yTicks) * i;
    svg.append(el('line', { x1: m.left, x2: W - m.right, y1: sy(y), y2: sy(y), stroke: '#d1d9e0' }));
    svg.append(el('text', { x: m.left - 8, y: sy(y) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#59636e' }, yFormat(y)));
  }
  for (let i = 0; i <= 5; i++) {
    const x = (xMax / 5) * i;
    svg.append(el('text', { x: sx(x), y: H - m.bottom + 18, 'text-anchor': 'middle', 'font-size': 12, fill: '#59636e' }, xFormat(x)));
  }
  svg.append(el('text', { x: (m.left + W - m.right) / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 12, fill: '#59636e' }, xLabel));

  if (marker && marker <= xMax) {
    svg.append(el('line', { x1: sx(marker), x2: sx(marker), y1: m.top, y2: H - m.bottom, stroke: '#59636e', 'stroke-dasharray': '4 4' }));
  }

  for (const s of series) {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
    svg.append(el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2.5 }));
  }

  container.replaceChildren(svg);
}
