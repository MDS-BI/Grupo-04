import { formatClp, stageSummaryBars } from '../crm-metrics.js';

/**
 * Banda compacta de distribución por etapa.
 *
 * Es una presentación pura sobre los `StageBucket[]` que ya calculó el panel:
 * no conoce `ModuleConfig`, no persiste y no vuelve a calcular la distribución.
 * Con al menos una oportunidad abierta (`hasOpen`) pinta una fila por bucket;
 * sin ninguna, muestra un estado informativo sin CTA.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function createIcon(size = 48) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');
  ['M3 16V8', 'M8 16V4', 'M13 16v-6', 'M17 16V6'].forEach((pathData) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathData);
    svg.appendChild(path);
  });
  return svg;
}

function span(text, className) {
  const node = document.createElement('span');
  node.className = className;
  node.textContent = text;
  return node;
}

function renderEmpty(container) {
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state empty-state--inline';

  const iconBox = document.createElement('span');
  iconBox.className = 'empty-state__icon';
  iconBox.setAttribute('aria-hidden', 'true');
  iconBox.appendChild(createIcon(48));
  wrapper.appendChild(iconBox);

  const title = document.createElement('h3');
  title.className = 'empty-state__title';
  title.textContent = 'Sin oportunidades abiertas';
  wrapper.appendChild(title);

  const text = document.createElement('p');
  text.className = 'empty-state__text';
  text.textContent = 'Cuando registres o reabras una oportunidad, verás aquí cuántas hay en cada etapa.';
  wrapper.appendChild(text);

  container.appendChild(wrapper);
}

export function renderStageDistribution({ container, buckets = [], hasOpen = false } = {}) {
  if (!container) return;
  container.replaceChildren();

  const list = Array.isArray(buckets) ? buckets : [];
  const open = Boolean(hasOpen);
  container.dataset.mode = open ? 'rows' : 'empty';

  if (!open) {
    renderEmpty(container);
    return;
  }

  const bars = stageSummaryBars(list);

  for (const [index, bucket] of list.entries()) {
    const count = Number(bucket.count) || 0;
    const bar = bars[index];
    const row = document.createElement('div');
    row.className = 'stage-row';
    row.dataset.status = bucket.status;

    row.appendChild(span(bucket.status, 'stage-row__label'));
    row.appendChild(span(String(count), 'stage-row__count'));
    row.appendChild(span(formatClp(bucket.amount), 'stage-row__amount'));

    const track = document.createElement('span');
    track.className = 'stage-bar-track';

    const barNode = document.createElement('span');
    barNode.className = 'stage-bar';
    barNode.dataset.result = bar ? bar.result : 'open';
    barNode.setAttribute('aria-hidden', 'true');
    barNode.style.width = bar ? `${bar.ratio * 100}%` : '0%';
    track.appendChild(barNode);

    row.appendChild(track);
    container.appendChild(row);
  }
}
