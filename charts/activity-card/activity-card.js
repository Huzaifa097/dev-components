(() => {
  const tagName = 'activity-card';
  if (customElements.get(tagName)) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const defaultColors = ['#fc5cb3', '#97e600', '#00bdf5'];
  const defaults = {
    title: 'Activity', locale: 'en-US', duration: 260,
    showTitle: true, showLegend: true, showRings: true, highContrast: false,
  };
  const styles = `
    :host {
      display: block;
      inline-size: 100%;
      max-inline-size: var(--activity-width, 448px);
      container-type: inline-size;
      color-scheme: light;
    }
    *, *::before { box-sizing: border-box; }
    [hidden] { display: none !important; }
    section {
      --surface: var(--activity-background, #f5f5f5);
      --tile: var(--activity-tile-background, #fff);
      --label: var(--activity-label-color, #787878);
      --value: var(--activity-value-color, #141414);
      --focus: var(--activity-focus-color, #175979);
      color: var(--value);
      background: var(--surface);
      border-radius: var(--activity-radius, 20px);
      padding: 16px 10px 19px;
      font: 450 var(--activity-font-size, 14px)/20px var(--activity-font, Inter, Arial, sans-serif);
      -webkit-tap-highlight-color: transparent;
    }
    h2 {
      margin: 0 6px 11px;
      color: var(--label);
      font: inherit;
      font-weight: 550;
    }
    .legend { display: grid; grid-template-columns: repeat(var(--count), minmax(0, 1fr)); gap: 8px; }
    button {
      min-inline-size: 0;
      min-block-size: 57px;
      padding: 8px 10px;
      border: 0;
      border-radius: 11px;
      background: var(--tile);
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
      touch-action: manipulation;
      transition: background-color var(--transition) ease-out, box-shadow var(--transition) ease-out;
    }
    button:focus-visible {
      outline: 2px solid var(--focus);
      outline-offset: 1px;
    }
    .label, .value { display: block; overflow-wrap: anywhere; }
    .label {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--label);
      transition: color var(--transition) ease-out;
    }
    .label::before {
      content: '';
      flex: 0 0 12px;
      block-size: 12px;
      border-radius: 4px;
      background: var(--accent);
      transition: background-color var(--transition) ease-out;
    }
    .value {
      margin-block-start: 1px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      transition: color var(--transition) ease-out;
    }
    .plot {
      display: block;
      inline-size: min(100%, var(--activity-ring-size, 182px));
      block-size: auto;
      overflow: visible;
      margin: 25px auto 0;
    }
    .track, .progress, .hit { fill: none; stroke-width: 18; }
    .track { stroke: color-mix(in srgb, var(--accent) 16%, var(--surface)); }
    .progress { stroke: var(--accent); stroke-linecap: round; }
    .track, .progress { transition: stroke var(--transition) ease-out; }
    .hit { stroke: transparent; pointer-events: stroke; cursor: pointer; touch-action: manipulation; }
    .plot[data-passive] .hit { pointer-events: none; }
    button[data-faded] {
      background: color-mix(in srgb, var(--tile) 36%, var(--surface));
    }
    button[data-faded] .label { color: color-mix(in srgb, var(--label) 55%, var(--surface)); }
    button[data-faded] .value { color: color-mix(in srgb, var(--value) 52%, var(--surface)); }
    button[data-faded] .label::before { background: color-mix(in srgb, var(--accent) 54%, var(--surface)); }
    g[data-faded] .track { stroke: color-mix(in srgb, var(--accent) 7%, var(--surface)); }
    g[data-faded] .progress { stroke: color-mix(in srgb, var(--accent) 55%, var(--surface)); }
    g[data-active] .progress { stroke: var(--active-accent, var(--accent)); }
    .accessible { --label: var(--activity-label-color, #585858); }
    .accessible button[data-faded] .label { color: var(--label); }
    .accessible button[data-faded] .value { color: var(--value); }
    .accessible button[data-active] { box-shadow: inset 0 0 0 2px var(--focus); }
    .sr-only {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      padding: 0;
      margin: -1px;
      clip-path: inset(50%);
      overflow: hidden;
      white-space: nowrap;
    }
    @container (max-width: 350px) {
      .legend { gap: 6px; }
      button { padding-inline: 8px; }
      .label { gap: 4px; }
      .label::before { flex-basis: 10px; block-size: 10px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before { transition: none !important; }
    }
  `;

  function svgElement(name, attributes = {}) {
    const element = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function makeFormatter(metric, locale) {
    if (typeof metric.format === 'function') return value => String(metric.format(value, locale));
    if (metric.format === 'duration') {
      const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
      const minutes = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, maximumFractionDigits: 0 });
      return value => {
        const rounded = Math.round(value);
        return `${whole.format(Math.floor(rounded / 60))}h ${minutes.format(rounded % 60)}m`;
      };
    }
    const digits = metric.decimals ?? 0;
    const options = { minimumFractionDigits: digits, maximumFractionDigits: digits };
    if (metric.currency) Object.assign(options, { style: 'currency', currency: metric.currency });
    if (metric.format === 'percent') options.style = 'percent';
    const formatter = new Intl.NumberFormat(locale, options);
    return value => {
      const formatted = formatter.format(metric.format === 'percent' ? value / 100 : value);
      return metric.unit ? `${formatted} ${metric.unit}` : formatted;
    };
  }

  function prepareMetrics(data, locale) {
    if (!Array.isArray(data) || data.length > 3) throw new TypeError('Use an array of up to three metrics.');
    const ids = new Set();
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
    return data.map((metric, index) => {
      const { id, label, value, goal } = metric;
      if (typeof id !== 'string' || !id || ids.has(id) || typeof label !== 'string' || !label ||
          !Number.isFinite(value) || value < 0 || !Number.isFinite(goal) || goal <= 0) {
        throw new TypeError('Each metric needs a unique ID, a label, a nonnegative value and a positive goal.');
      }
      ids.add(id);
      const format = makeFormatter(metric, locale);
      const ratio = value / goal;
      const valueText = format(value);
      const summary = `${label}, ${valueText}. Goal ${format(goal)}. ${percent.format(ratio)} of goal.`;
      return { ...metric, color: metric.color ?? defaultColors[index], format, valueText, summary };
    });
  }

  class ActivityCard extends HTMLElement {
    #metrics = [];
    #settings = { ...defaults };
    #views = new Map();
    #shown = new Map();
    #hover = null;
    #focus = null;
    #selected = null;
    #active = null;
    #frame = 0;
    #motion = matchMedia('(prefers-reduced-motion: reduce)');
    #root;
    #section;
    #title;
    #legend;
    #plot;
    #alternative;

    constructor() {
      super();
      this.#root = this.attachShadow({ mode: 'open' });
      this.#root.innerHTML = `
        <style>${styles}</style>
        <section aria-label="Activity">
          <h2 id="title"></h2>
          <div class="legend"></div>
          <svg class="plot" viewBox="0 0 182 182" width="182" height="182" aria-hidden="true"></svg>
          <ul class="sr-only" aria-label="Activity data" hidden></ul>
        </section>`;
      this.#section = this.#root.querySelector('section');
      this.#title = this.#root.querySelector('h2');
      this.#legend = this.#root.querySelector('.legend');
      this.#plot = this.#root.querySelector('svg');
      this.#alternative = this.#root.querySelector('ul');

      // Keep today's selection while hovering over another metric.
      for (const zone of [this.#legend, this.#plot]) {
        zone.addEventListener('pointermove', event => {
          if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
          this.#hover = event.target.closest('[data-metric]')?.dataset.metric ?? null;
          this.#highlight();
        });
        zone.addEventListener('pointerleave', () => {
          this.#hover = null;
          this.#highlight();
        });
        zone.addEventListener('click', event => {
          const id = event.target.closest('[data-metric]')?.dataset.metric;
          if (id) this.#select(this.#selected === id ? null : id);
        });
      }

      this.#legend.addEventListener('focusin', event => {
        this.#focus = event.target.matches('button:focus-visible') ? event.target.dataset.metric : null;
        this.#highlight();
      });
      this.#legend.addEventListener('focusout', () => {
        this.#focus = null;
        this.#highlight();
      });
      this.#section.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          this.#clear();
          return;
        }
        const index = this.#metrics.findIndex(metric => metric.id === event.target.dataset.metric);
        const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (index < 0 || !offset) return;
        event.preventDefault();
        const size = this.#metrics.length;
        const next = this.#metrics[(index + offset + size) % size];
        this.#views.get(next.id).button.focus();
      });
      this.#section.addEventListener('click', event => {
        if (!event.target.closest('[data-metric]')) this.#clear();
      });
    }

    connectedCallback() {
      this.ownerDocument.addEventListener('pointerdown', this.#outside);
      this.#motion.addEventListener('change', this.#motionChanged);
      // Replay assignments made before the custom element was registered.
      for (const property of ['options', 'metrics', 'selectedMetric']) {
        if (!Object.hasOwn(this, property)) continue;
        const value = this[property];
        delete this[property];
        this[property] = value;
      }
      this.#render();
    }

    disconnectedCallback() {
      this.ownerDocument.removeEventListener('pointerdown', this.#outside);
      this.#motion.removeEventListener('change', this.#motionChanged);
      cancelAnimationFrame(this.#frame);
      this.#hover = null;
      this.#focus = null;
    }

    #outside = event => {
      if (!event.composedPath().includes(this)) this.#clear();
    };

    #motionChanged = event => {
      if (event.matches) this.#animate();
    };

    get metrics() { return this.#metrics.map(metric => ({ ...metric })); }
    set metrics(data) {
      const prepared = prepareMetrics(data, this.#settings.locale);
      this.#metrics = data.map(metric => ({ ...metric }));
      this.#render(prepared);
    }

    get options() { return { ...this.#settings }; }
    set options(settings) {
      const next = { ...this.#settings, ...settings };
      if (!Number.isFinite(next.duration) || next.duration < 0) throw new TypeError('Duration must be nonnegative.');
      const prepared = prepareMetrics(this.#metrics, next.locale);
      this.#settings = next;
      this.#render(prepared);
    }

    get selectedMetric() { return this.#selected; }
    set selectedMetric(id) {
      if (id !== null && !this.#metrics.some(metric => metric.id === id)) return;
      this.#select(id);
    }

    #clear() {
      this.#hover = null;
      this.#focus = null;
      this.#select(null);
    }

    #select(id) {
      const changed = id !== this.#selected;
      this.#selected = id;
      this.#highlight();
      if (!changed) return;
      const metric = this.#metrics.find(item => item.id === id);
      const detail = { id, metric: metric ? { ...metric } : null, dateRange: this.#settings.dateRange };
      this.dispatchEvent(new CustomEvent('activity-select', { detail, bubbles: true, composed: true }));
      this.#settings.onSelect?.(detail);
    }

    #highlight() {
      const next = this.#hover ?? this.#focus ?? this.#selected;
      for (const [id, { button, ring }] of this.#views) {
        for (const node of [button, ring]) {
          node.toggleAttribute('data-active', next === id);
          node.toggleAttribute('data-faded', next !== null && next !== id);
        }
        button.setAttribute('aria-pressed', String(this.#selected === id));
      }
      if (next === this.#active) return;
      this.#active = next;
      const detail = { id: next, dateRange: this.#settings.dateRange };
      this.dispatchEvent(new CustomEvent('activity-highlight', { detail, bubbles: true, composed: true }));
      this.#settings.onHighlight?.(detail);
    }

    #createView(id) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.metric = id;
      const label = document.createElement('span');
      label.className = 'label';
      const value = document.createElement('span');
      value.className = 'value';
      button.append(label, value);
      const ring = svgElement('g');
      const track = svgElement('circle', { class: 'track', cx: 91, cy: 91 });
      const progress = svgElement('path', { class: 'progress' });
      const hit = svgElement('circle', { class: 'hit', cx: 91, cy: 91, 'data-metric': id });
      ring.append(track, progress, hit);
      return { button, label, value, ring, track, progress, hit, alternative: document.createElement('li') };
    }

    #render(metrics = prepareMetrics(this.#metrics, this.#settings.locale)) {
      const settings = this.#settings;
      this.#section.hidden = !metrics.length;
      this.#section.classList.toggle('accessible', settings.highContrast);
      this.#section.setAttribute('aria-label', settings.dateRange ? `${settings.title}, ${settings.dateRange}` : settings.title);
      this.#section.style.setProperty('--transition', `${settings.duration}ms`);
      this.#title.hidden = !settings.showTitle;
      this.#title.textContent = settings.title;
      this.#legend.hidden = !settings.showLegend;
      this.#legend.style.setProperty('--count', metrics.length);
      this.#plot.toggleAttribute('hidden', !settings.showRings);
      this.#plot.toggleAttribute('data-passive', !settings.showLegend);
      this.#alternative.hidden = settings.showLegend;
      for (const [id, view] of this.#views) {
        if (metrics.some(metric => metric.id === id)) continue;
        for (const node of [view.button, view.ring, view.alternative]) node.remove();
        this.#views.delete(id);
        this.#shown.delete(id);
      }

      metrics.forEach((metric, index) => {
        const view = this.#views.get(metric.id) ?? this.#createView(metric.id);
        this.#views.set(metric.id, view);
        view.label.textContent = metric.label;
        view.button.setAttribute('aria-label', metric.summary);
        view.alternative.textContent = metric.summary;
        view.radius = 82 - index * 24;
        view.track.setAttribute('r', view.radius);
        view.hit.setAttribute('r', view.radius);
        for (const node of [view.button, view.ring]) {
          node.style.setProperty('--accent', metric.color);
          if (metric.activeColor) node.style.setProperty('--active-accent', metric.activeColor);
          else node.style.removeProperty('--active-accent');
        }
        for (const [parent, node] of [[this.#legend, view.button], [this.#plot, view.ring], [this.#alternative, view.alternative]]) {
          if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null);
        }
      });
      if (!this.#views.has(this.#hover)) this.#hover = null;
      if (!this.#views.has(this.#focus)) this.#focus = null;
      this.#animate(metrics);
      if (this.#selected !== null && !this.#views.has(this.#selected)) this.#select(null);
      else this.#highlight();
    }

    #paint(metric, value, goal) {
      const view = this.#views.get(metric.id);
      const ratio = Math.min(value / goal, 1);
      this.#shown.set(metric.id, { value, goal });
      const label = value === metric.value ? metric.valueText : metric.format(value);
      if (view.value.textContent !== label) view.value.textContent = label;

      const radius = view.radius;
      if (ratio <= 0) {
        view.progress.removeAttribute('d');
      } else if (ratio >= 1) {
        view.progress.setAttribute('d', `M91 ${91 - radius} a${radius} ${radius} 0 1 1 0 ${2 * radius} a${radius} ${radius} 0 1 1 0 ${-2 * radius}z`);
      } else {
        const angle = 2 * Math.PI * ratio;
        const x = 91 + radius * Math.sin(angle);
        const y = 91 - radius * Math.cos(angle);
        view.progress.setAttribute('d', `M91 ${91 - radius} A${radius} ${radius} 0 ${ratio > 0.5 ? 1 : 0} 1 ${x} ${y}`);
      }
    }

    #animate(metrics = prepareMetrics(this.#metrics, this.#settings.locale)) {
      cancelAnimationFrame(this.#frame);
      const { duration } = this.#settings;
      const animated = [];
      for (const metric of metrics) {
        const from = this.#shown.get(metric.id);
        if (!from || this.#motion.matches || !this.isConnected || duration === 0 ||
            (from.value === metric.value && from.goal === metric.goal)) {
          this.#paint(metric, metric.value, metric.goal);
        } else {
          this.#paint(metric, from.value, from.goal);
          animated.push({ metric, from });
        }
      }
      if (!animated.length) return;
      const start = performance.now();
      const tick = now => {
        const time = Math.min(1, Math.max(0, (now - start) / duration));
        const progress = 1 - (1 - time) ** 3;
        for (const { metric, from } of animated) {
          const value = time === 1 ? metric.value : from.value + (metric.value - from.value) * progress;
          const goal = time === 1 ? metric.goal : from.goal + (metric.goal - from.goal) * progress;
          this.#paint(metric, value, goal);
        }
        if (time < 1) this.#frame = requestAnimationFrame(tick);
      };
      this.#frame = requestAnimationFrame(tick);
    }
  }

  customElements.define(tagName, ActivityCard);
})();
