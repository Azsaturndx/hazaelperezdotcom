/* Browser charts that share proposal data with the vector PDF. */
(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  function element(tag, attrs = {}, content) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function block(tag, className, content) {
    const node = document.createElement(tag);
    node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function renderSavings(plot, items) {
    const { observed, estimated, savings, share } = window.QuotePDF.savingsSummary(items);
    const { money } = window.QuotePDF;
    const layout = block('div', 'finops-comparison');
    const header = block('div', 'finops-comparison-heading');
    header.append(block('span', '', 'Gasto observado'), block('strong', '', `${money(observed)} USD`));
    const base = block('div', 'finops-track finops-track-base');
    base.setAttribute('aria-hidden', 'true');
    const track = block('div', 'finops-track');
    track.setAttribute('aria-hidden', 'true');
    const spendSegment = block('span', 'finops-segment-spend');
    spendSegment.style.flexBasis = `${(1 - share) * 100}%`;
    track.append(spendSegment, block('span', 'finops-segment-saving'));
    const metrics = block('div', 'finops-comparison-metrics');
    const spendTile = block('div', 'finops-amount');
    spendTile.append(block('span', '', 'Gasto estimado'), block('strong', '', `${money(estimated)} USD`));
    const savingsTile = block('div', 'finops-amount finops-amount-saving');
    savingsTile.append(block('span', '', 'Ahorro propuesto'), block('strong', '', `${money(savings)} USD`), block('small', '', `${(share * 100).toFixed(1)}% de la referencia`));
    metrics.append(spendTile, savingsTile);
    layout.append(header, base, track, metrics);
    plot.replaceChildren(layout);
  }

  for (const figure of document.querySelectorAll('[data-proposal-chart]:not([data-proposal-chart="spend-grid"])')) {
    const model = window.QuotePDF.readChart(figure);
    const plot = figure.querySelector('.chart-plot');
    if (model.kind === 'savings') {
      renderSavings(plot, model.items);
      plot.hidden = false;
      continue;
    }
    const pie = model.kind === 'pie';
    const svg = element('svg', { viewBox: pie ? '0 0 240 240' : '0 0 680 300', role: 'img', 'aria-label': model.title });
    const total = model.items.reduce((sum, item) => sum + item.value, 0);
    const format = value => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    svg.append(element('title', {}, model.title));
    svg.append(element('desc', {}, model.items.map(item => `${item.label}: ${pie ? `${item.value} horas, ${(item.value / total * 100).toFixed(1)}%` : `$${format(item.value)} USD/mes`}`).join('; ')));
    if (pie) {
      let angle = -Math.PI / 2;
      model.items.forEach((item, index) => {
        const end = angle + item.value / total * Math.PI * 2;
        const point = a => `${120 + 104 * Math.cos(a)} ${120 + 104 * Math.sin(a)}`;
        const path = element('path', { d: `M120 120 L${point(angle)} A104 104 0 ${end - angle > Math.PI ? 1 : 0} 1 ${point(end)} Z`, class: `chart-series-${index}` });
        svg.append(path);
        const li = figure.querySelectorAll('[data-hours]')[index];
        li.querySelector('.chart-swatch').classList.add(`chart-series-${index}`);
        const percent = document.createElement('strong');
        percent.className = 'chart-percent'; percent.textContent = `${(item.value / total * 100).toFixed(1)}%`;
        li.append(percent);
        angle = end;
      });
    } else {
      const max = model.max || Math.ceil(Math.max(...model.items.map(item => item.value)) / 500) * 500;
      const left = 145, length = 430;
      [0, max / 2, max].forEach(value => {
        const x = left + value / max * length;
        svg.append(element('line', { x1: x, x2: x, y1: 25, y2: 245, class: 'chart-grid' }));
        svg.append(element('text', { x, y: 272, 'text-anchor': 'middle', class: 'chart-tick' }, `$${format(value)}`));
      });
      model.items.forEach((item, index) => {
        const y = 42 + index * 72, barWidth = item.value / max * length;
        svg.append(element('text', { x: left - 14, y: y + 24, 'text-anchor': 'end' }, item.label));
        svg.append(element('rect', { x: left, y, width: barWidth, height: 36, rx: 4, class: 'chart-bar' }));
        svg.append(element('text', { x: left + barWidth + 10, y: y + 24, class: 'chart-value' }, `$${format(item.value)}`));
      });
    }
    plot.replaceChildren(svg); plot.hidden = false;
  }
})();
