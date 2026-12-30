// The visible table is also the chart's data source. Its estimates are in thousands SAAR.
const monthlyData = document.querySelector('#monthly-data');
const observations = [...monthlyData.querySelectorAll('tbody tr')].map(row => {
  const [month, actual, model, baseline, age] = [...row.cells].map(cell => cell.textContent);
  return {
    month,
    actual: Number(actual),
    model: Number(model),
    baseline: Number(baseline),
    age: Number(age),
    row
  };
});

const explorer = document.querySelector('#explorer');
const plot = explorer.querySelector('.plot');
const svg = plot.querySelector('svg');
const output = explorer.querySelector('output');
const [previous, next] = explorer.querySelectorAll('.month-picker button');
const [starts, errors] = explorer.querySelectorAll('.chart-modes button');
const [actualLabel, , baselineLabel] = explorer.querySelectorAll('.chart-key span');
const last = observations.length - 1;
let selected = last;
let showErrors = false;
let left, step, cursor, y;

function showMonth(index) {
  if (index < 0 || index > last) return;
  observations[selected].row.removeAttribute('aria-current');
  selected = index;
  const { month, actual, model, baseline, row } = observations[selected];
  row.setAttribute('aria-current', 'true');
  // Keep focus on the button when a keyboard user reaches either end.
  previous.setAttribute('aria-disabled', selected === 0);
  next.setAttribute('aria-disabled', selected === last);
  cursor.setAttribute('transform', `translate(${left + selected * step} 0)`);
  const values = showErrors ? [Math.abs(baseline - actual), Math.abs(model - actual)] : [actual, model];
  cursor.querySelectorAll('circle').forEach((point, i) => point.setAttribute('cy', y(values[i])));

  const comparison = showErrors
    ? `Model ${Math.abs(model - actual).toFixed(1)} · Baseline ${Math.abs(baseline - actual).toFixed(1)}`
    : `First estimate ${actual.toLocaleString('en-GB')} · Model ${model.toLocaleString('en-GB', { minimumFractionDigits: 1 })}`;
  const title = document.createElement('strong');
  title.textContent = month;
  output.replaceChildren(title, comparison);
  plot.setAttribute('aria-valuenow', selected + 1);
  plot.setAttribute('aria-valuetext', `${month}, ${comparison}, thousands of units annualised`);
}

function draw() {
  const width = plot.clientWidth;
  if (!width) return;
  const height = plot.clientHeight;
  left = showErrors ? 32 : 44;
  step = (width - left - 24) / last;
  const x = index => left + step * index;
  const top = 14;
  const bottom = height - 32;
  const ticks = showErrors ? [0, 75, 150, 225, 300] : [1100, 1200, 1300, 1400, 1500, 1600];
  y = value => bottom - (bottom - top) * (value - ticks[0]) / (ticks.at(-1) - ticks[0]);
  const monthTicks = width < 450 ? [0, 8, 16, last] : [0, 4, 8, 12, 16, 20, last];

  function series(field, colour, dash = '') {
    const points = observations.map((d, i) => {
      const value = showErrors ? Math.abs(d[field] - d.actual) : d[field];
      return `${x(i)},${y(value)}`;
    });
    return `<polyline points="${points.join(' ')}" fill="none" stroke="${colour}"
      stroke-width="2.5" stroke-linejoin="round" ${dash}/>`;
  }

  // Mark every month when both inputs were older than the preceding month.
  svg.innerHTML = `
    ${observations.map((d, i) => d.age > 1 ?
      `<rect x="${x(i - 0.5)}" width="${step + 0.5}" y="${top}" height="${bottom - top}" fill="#eee2cf"/>` : '').join('')}
    ${ticks.map(value => `
      <line x1="${left}" x2="${x(last)}" y1="${y(value)}" y2="${y(value)}" stroke="#ced0cf"/>
      <text x="${left - 8}" y="${y(value) + 4}" text-anchor="end">${value.toLocaleString('en-GB')}</text>`).join('')}
    ${monthTicks.map(i => `
      <text x="${x(i)}" y="${bottom + 22}" text-anchor="middle">${observations[i].month.replace(' 20', ' ’')}</text>`).join('')}
    ${showErrors ? series('baseline', 'var(--muted)', 'stroke-dasharray="5 4"') : series('actual', 'var(--line-blue)')}
    ${series('model', 'var(--line-red)')}
    ${showErrors ? '' : observations.map((d, i) =>
      `<circle cx="${x(i)}" cy="${y(d.actual)}" r="2.5" fill="white" stroke="var(--line-blue)" stroke-width="1.8"/>`).join('')}
    <g>
      <line y1="${top}" y2="${bottom}" stroke="currentColor" stroke-dasharray="2 3"/>
      <circle r="5" stroke="white" stroke-width="1.5" fill="${showErrors ? 'var(--muted)' : 'var(--line-blue)'}"/>
      <circle r="4" stroke="white" stroke-width="1.5" fill="var(--line-red)"/>
      <path d="M-4 ${bottom + 5}l4 -5 4 5z"/>
    </g>`;
  cursor = svg.querySelector('g');
  showMonth(selected);
}

function setMode(isError) {
  showErrors = isError;
  starts.setAttribute('aria-pressed', !isError);
  errors.setAttribute('aria-pressed', isError);
  actualLabel.hidden = isError;
  baselineLabel.hidden = !isError;
  draw();
}

starts.addEventListener('click', () => setMode(false));
errors.addEventListener('click', () => setMode(true));
previous.addEventListener('click', () => showMonth(selected - 1));
next.addEventListener('click', () => showMonth(selected + 1));

function inspect(event) {
  const x = event.clientX - plot.getBoundingClientRect().left - left;
  const index = Math.max(0, Math.min(Math.round(x / step), last));
  if (index !== selected) showMonth(index);
}

// Vertical touch scrolling cancels the pointer before release.
plot.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') inspect(event);
});
plot.addEventListener('pointerup', inspect);
plot.addEventListener('keydown', event => {
  const positions = {
    ArrowLeft: selected - 1,
    ArrowDown: selected - 1,
    ArrowRight: selected + 1,
    ArrowUp: selected + 1,
    Home: 0,
    End: last
  };
  if (positions[event.key] === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  showMonth(positions[event.key]);
});

explorer.hidden = false;
setMode(false);
monthlyData.open = location.hash === '#monthly-data';
new ResizeObserver(draw).observe(plot);
