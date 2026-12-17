(() => {
  if (customElements.get('visitors-chart')) return;
  const template = document.createElement('template');
  template.innerHTML = `<style>
    :host{display:block;container-type:inline-size;--lime:#9ae600;--sky:#2b90ff;--purple:#c27aff;--axis:#a3a3a3;max-width:var(--chart-width,576px);--muted:#737373}
    *{box-sizing:border-box}
    section{position:relative;height:var(--chart-height,365px);border-radius:16px;background:#f7f7f7;color:#0a0a0a;font:500 14px/20px var(--chart-font,Inter,Arial,sans-serif);padding:16px;letter-spacing:0}
    header,footer,.value,button{display:flex;align-items:center;gap:8px}
    header{align-items:flex-start;justify-content:space-between}
    .caption,.label{color:var(--muted)}
    .value{font-size:24px;line-height:30px;margin-top:4px;letter-spacing:0}
    em{font:500 14px/24px var(--chart-font,Inter,Arial,sans-serif);color:#426712;background:#d9f99d;padding:0 6px;border-radius:6px}
    button{color:inherit;cursor:pointer;border:0;font:inherit;letter-spacing:inherit;background:white;border-radius:10px;padding:6px 8px;white-space:nowrap}
    button:focus-visible{outline:2px solid #1665bc;outline-offset:1px}
    .picker,aside{border:1px solid #eaeaea;box-shadow:0 1px 2px #0000000d,0 2px 5px #00000004}
    .picker{height:32px;min-width:122px;justify-content:space-between;gap:6px}
    button svg{color:#737373;width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
    .picker[aria-expanded=true] svg:last-child{transform:rotate(180deg)}
    aside{background:white;position:absolute;z-index:2;right:16px;top:52px;width:188px;border-radius:16px;padding:8px}
    aside button{width:100%;justify-content:space-between;height:32px}
    aside button+button{margin-top:4px}
    aside button:hover,aside button[aria-pressed=true]{background:#f7f7f7}
    footer{position:absolute;bottom:8px;left:8px;right:8px}
    footer>div{flex:1;min-width:0;background:white;border-radius:11px;padding:8px 10px;height:57px}
    .label{display:flex;align-items:center;gap:6px;font-weight:440;margin-bottom:1px}
    .label:before{content:'';width:12px;height:12px;border-radius:4px;background:var(--color);flex:none}

    [hidden]{display:none!important}
    .plot{position:absolute;left:60px;right:22px;top:92px;bottom:111px}
    .plot svg,.hits{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .hits{display:flex}
    .hits button{flex:1;min-width:0;padding:0;background:transparent;touch-action:manipulation}
    .axis{fill:var(--axis);font-size:12px}
    .month{font-size:13px;transition:fill 150ms}
    .current{fill:currentColor}
    .bands{transition:opacity 150ms}
    .inspect .bands{opacity:.46}
    .picker svg:last-child{transition:transform 160ms}
    aside{max-height:220px;overflow:auto;animation:reveal 150ms ease-out}
    aside button:hover,aside button[aria-pressed=true]{background:#f5f5f5}
    @keyframes reveal{from{opacity:0;transform:translateY(-4px)}}
    .value{white-space:nowrap}
    em.negative{color:#922337;background:#ffdee4}
    @container(max-width:480px){
      section{font-size:12px;padding:14px 10px}
      .plot{left:42px;right:16px}
      .axis{font-size:10px}
      .month{font-size:11px}
      .picker{min-width:0;gap:4px;padding:5px}
      aside{right:10px}
      footer{gap:5px}
      footer>div{padding:8px 6px}
      .label{font-size:11px;gap:4px}
      .label:before{width:9px;height:9px}
      .value{font-size:21px;gap:5px}
      em{font-size:12px;padding:0 4px}
    }
    @container(max-width:350px){.picker svg:first-child{display:none}.label{font-size:10px}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
    </style>
    <section hidden>
      <header><div><div class="caption"></div><div class="value"><span></span><em></em></div></div>
      <button class="picker" aria-expanded="false" aria-controls="ranges"><svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 1.5v3M11 1.5v3M2 7h12"/></svg><span></span><svg viewBox="0 0 16 16"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg></button></header>
      <aside id="ranges" hidden></aside>

      <div class="plot"><svg aria-hidden="true"></svg><div class="hits"></div></div>
      <footer></footer>
    </section>`;

  const colors = ['var(--lime)', 'var(--sky)', 'var(--purple)'];
  const lines = ['var(--organic-line,#76c800)', 'var(--referral-line,#2b90ff)', 'var(--paid-line,#b443ff)'];
  const sum = values => values.reduce((total, value) => total + value, 0);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Horizontal tangents at turning points prevent overshooting adjacent values.
  function curve(points, step, origin = 0) {
    const slopes = points.map((y, i) => {
      if (!i) return points[1] - y;
      if (i === points.length - 1) return (y - points[i - 1]) * 1.2;
      const left = y - points[i - 1];
      const right = points[i + 1] - y;
      return left * right > 0 ? 2 * left * right / (left + right) : 0;
    });
    let path = 'M' + origin + ' ' + points[0];
    for (let i = 1; i < points.length; i++) {
      const x = origin + i * step;
      path += ` C${x - step * 2/3} ${points[i-1] + slopes[i-1]/3} ${x - step/3} ${points[i] - slopes[i]/3} ${x} ${points[i]}`;
    }
    return path;
  }

  class VisitorsChart extends HTMLElement {
    #data = [];
    #period = 0;
    #active = -1;
    #frame;
    #display;
    #config = {
      title: 'Visitors', labels: ['Organic','Referral','Paid'], locale: 'en-US',
      duration: 260, showGrowth: true, showLegend: true, showPicker: true
    };
    #format = new Intl.NumberFormat('en-US');
    #resize = new ResizeObserver(() => this.#draw());

    constructor() {
      super();
      const root = this.attachShadow({mode:'open'});
      root.append(template.content.cloneNode(true));
      this.el = selector => root.querySelector(selector);
      const picker = this.el('.picker');
      const menu = this.el('aside');
      const hits = this.el('.hits');
      picker.onclick = () => this.#toggle(menu.hidden);
      picker.onkeydown = event => {
        if (event.key !== 'ArrowDown') return;
        event.preventDefault();
        this.#toggle(true);
        menu.children[this.#period].focus();
      };
      root.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          if (!menu.hidden) picker.focus();
          this.#toggle(false);
          this.#inspect(-1);
          return;
        }
        const parent = event.target.parentElement;
        if (parent !== menu && parent !== hits) return;
        const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[event.key];
        if (!delta) return;
        event.preventDefault();
        const items = [...parent.children];
        items[(items.indexOf(event.target) + delta + items.length) % items.length].focus();
      });
      root.addEventListener('focusin', event => {
        if (!menu.contains(event.target) && event.target !== picker) this.#toggle(false);
      });
      root.addEventListener('pointerdown', event => {
        if (!event.target.closest('aside,.picker')) this.#toggle(false);
        if (!hits.contains(event.target)) this.#inspect(-1);
      });
      hits.onpointerleave = event => {
        if (event.pointerType !== 'touch') this.#inspect(-1);
      };
    }

    connectedCallback() {
      for (const key of ['options','periods']) {
        if (!Object.hasOwn(this,key)) continue;
        const value = this[key];
        delete this[key];
        this[key] = value;
      }
      this.#resize.observe(this.el('.plot'));
      for (const type of ['pointerdown','focusin']) this.ownerDocument.addEventListener(type,this.#outside);
      if (this.#data.length) this.#render();
    }

    disconnectedCallback() {
      cancelAnimationFrame(this.#frame);
      this.#resize.disconnect();
      for (const type of ['pointerdown','focusin']) this.ownerDocument.removeEventListener(type,this.#outside);
    }

    #outside = event => {
      if (event.composedPath().includes(this)) return;
      this.#toggle(false);
      this.#inspect(-1);
    };

    set options(value) {
      const next = {...this.#config,...value};
      if (!Array.isArray(next.labels) || next.labels.length !== 3 ||
          !Number.isFinite(next.duration) || next.duration < 0) throw new TypeError('Provide three labels and a nonnegative duration.');
      this.#format = new Intl.NumberFormat(next.locale);
      this.#config = {...next,labels:[...next.labels]};
      if (this.#data.length) this.#render();
    }

    set periods(periods) {
      if (!Array.isArray(periods) || !periods.length) throw new TypeError('Provide at least one period.');
      this.#data = periods.map(({label,rows,previous}) => {
        if (!label || !Array.isArray(rows) || !rows.length || rows.length > 12 ||
            rows.some(row => !row.label || !Array.isArray(row.values) || row.values.length !== 3 ||
              row.values.some(value => !Number.isSafeInteger(value) || value < 0 || value > Number.MAX_SAFE_INTEGER/36)) ||
            (previous != null && (!Number.isSafeInteger(previous) || previous < 0))) {
          throw new TypeError('Invalid visitors period. Check labels, rows and nonnegative integer counts.');
        }
        const totals = colors.map((_,i) => sum(rows.map(row => row.values[i])));
        const growth = previous ? (sum(totals)/previous - 1)*100 : null;
        return {label, rows:structuredClone(rows), totals, growth};
      });
      this.#period = 0;
      this.#render();
    }

    get #range() { return this.#data[this.#period]; }

    #toggle(open) {
      this.el('aside').hidden = !open;
      this.el('.picker').setAttribute('aria-expanded',String(open));
      if (open) this.#inspect(-1);
    }

    #render() {
      const config = this.#config;
      const section = this.el('section');
      section.hidden = false;
      section.setAttribute('aria-label',config.title + ', ' + this.#range.label);
      this.el('.picker').hidden = !config.showPicker || this.#data.length === 1;
      this.el('.picker span').textContent = this.#range.label;
      this.el('.plot').style.bottom = config.showLegend ? '' : '54px';
      this.el('footer').hidden = !config.showLegend;
      this.#toggle(false);
      this.el('aside').replaceChildren(...this.#data.map((period,index) => {
        const button = document.createElement('button');
        button.textContent = period.label;
        button.setAttribute('aria-pressed',String(index === this.#period));
        if (index === this.#period) button.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>');
        button.onclick = () => {
          this.#period = index;
          this.#render();
          this.el('.picker').focus();
          this.#emit('period',index);
        };
        return button;
      }));
      this.el('footer').replaceChildren(...config.labels.map((label,i) => {
        const tile = document.createElement('div');
        tile.style.setProperty('--color',colors[i]);
        tile.innerHTML = '<div class="label"></div><span></span>';
        tile.firstChild.textContent = label;
        return tile;
      }));
      this.el('.hits').replaceChildren(...this.#range.rows.map((row,index) => {
        const button = document.createElement('button');
        const parts = row.values.map((v,i) => config.labels[i] + ' ' + this.#format.format(v));
        button.setAttribute('aria-label',[row.label,this.#format.format(sum(row.values)),...parts].join(', '));
        button.onpointermove = event => {
          if (event.pointerType !== 'touch' && this.el('aside').hidden) this.#inspect(index);
        };
        button.onfocus = () => { if (button.matches(':focus-visible')) this.#inspect(index); };
        button.onblur = () => { if (this.#active === index) this.#inspect(-1); };
        button.onclick = () => this.#inspect(index);
        return button;
      }));
      this.#active = -1;
      this.#numbers();
      this.#draw();
    }

    #emit(type,index) {
      const detail = {period:this.#range.label,index,label:this.#range.rows[this.#active]?.label ?? null};
      this.dispatchEvent(new CustomEvent('visitors-' + type,{detail,bubbles:true,composed:true}));
    }

    #inspect(index) {
      if (index === this.#active) return;
      this.#active = index;
      this.#numbers();
      this.#mark();
      this.#emit('inspect',index);
    }

    #numbers() {
      cancelAnimationFrame(this.#frame);
      const {rows,totals,growth} = this.#range;
      const row = rows[this.#active];
      const target = row?.values ?? totals;
      const start = this.#display;
      const {title,duration,showGrowth,locale} = this.#config;
      this.el('.caption').textContent = row ? title + ' · ' + row.label : title;
      const badge = this.el('em');
      badge.hidden = !!row || growth == null || !showGrowth;
      const percent = new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1,signDisplay:'exceptZero'});
      const total = this.el('.value span');
      const cells = [...this.shadowRoot.querySelectorAll('footer span')];
      const paint = progress => {
        const values = target.map((v,i) => progress === 1 ? v : Math.round(start.values[i] + (v-start.values[i])*progress));
        const rate = progress === 1 || start.growth == null || growth == null ? growth : start.growth + (growth-start.growth)*progress;
        this.#display = {values,growth:rate};
        total.textContent = this.#format.format(sum(values));
        cells.forEach((cell,i) => cell.textContent = this.#format.format(values[i]));
        badge.textContent = rate == null ? '' : percent.format(rate) + '%';
        badge.classList.toggle('negative', rate < 0);
      };
      if (!start || !duration || motion.matches || !this.isConnected) return paint(1);
      const time = performance.now();
      const tick = now => {
        const fraction = Math.max(0,Math.min(1,(now-time)/duration));
        paint(motion.matches ? 1 : 1-(1-fraction)**3);
        if (fraction < 1 && !motion.matches) this.#frame = requestAnimationFrame(tick);
      };
      paint(0);
      this.#frame = requestAnimationFrame(tick);
    }

    #draw() {
      if (!this.#range) return;
      const {width,height} = this.el('.plot').getBoundingClientRect();
      if (!width || height <= 0) return;
      const {rows} = this.#range;
      const step = width / Math.max(1,rows.length-1);
      const largest = Math.max(...rows.map(row => sum(row.values)));
      const unit = 10**Math.floor(Math.log10(Math.max(1,largest/3)));
      const interval = Math.max(1, Math.ceil(largest/3/(unit/2)) * unit/2);
      const y = value => height * (1-value/(interval*3));
      const short = new Intl.NumberFormat(this.#config.locale,{notation:'compact',maximumFractionDigits:2});
      let grid = '';
      for (let i=0;i<=3;i++) {
        const top = y(i*interval);
        grid += `<path d="M0 ${top}H${width}" stroke="#eaeaea" stroke-dasharray="4 4"/>
          <text class="axis" x="-8" y="${top+(i===3?9:4)}" text-anchor="end">${short.format(i*interval)}</text>`;
      }
      const svg = this.el('.plot svg');
      let lower = 'L' + width + ' ' + height + ' H0';
      const paths = colors.map((color,i) => {
        const points = rows.map(row => y(sum(row.values.slice(0,i+1))));
        if (points.length === 1) points.push(points[0]);
        const line = curve(points,step);
        const area = line + ' ' + lower + 'Z';
        lower = curve([...points].reverse(),-step,width).replace('M','L');
        const bottom = Math.max(...points);
        const top = Math.min(...points);
        const end = i === 0 ? height : Math.min(height,bottom+65);
        return `<linearGradient id="fill${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${end+1}">
          <stop stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity=".025"/>
          </linearGradient>
          <path d="${area}" fill="url(#fill${i})"/>
          <path d="${line}" fill="none" stroke="${lines[i]}" stroke-width="1.8"/>`;
      });
      const labels = rows.map((_,i) => `<text class="axis month" x="${rows.length===1?width/2:i*step}" y="${height+27}" text-anchor="middle"></text>`);
      svg.innerHTML = grid + '<g class="bands">' + paths.reverse().join('') + '</g>' + labels.join('') + '<g class="marker"></g>';
      svg.querySelectorAll('.month').forEach((node,i) => {
        node.textContent = step < 24 ? Array.from(rows[i].label)[0] : rows[i].label;
      });
      this.el('.hits').style.width = 'auto';
      this.el('.hits').style.height = 'auto';
      const pad = Math.min(step/2,12);
      this.el('.hits').style.inset = `0 -${pad}px -32px`;
      [...this.el('.hits').children].forEach((button,i) => {
        button.style.flex = rows.length === 1 ? '1' : '0 0 ' + (i===0 || i===rows.length-1 ? step/2+pad : step) + 'px';
      });
      this.geometry = {step,width,height,y};
      this.#mark();
    }

    #mark() {
      if (!this.geometry) return;
      const {step,width,height,y} = this.geometry;
      const index = this.#active;
      const rows = this.#range.rows;
      this.el('.plot').classList.toggle('inspect',index >= 0);
      this.shadowRoot.querySelectorAll('.month').forEach((node,i) => node.classList.toggle('current',i===index));
      const marker = this.el('.marker');
      marker.replaceChildren();
      if (index < 0) return;
      const x = rows.length === 1 ? width/2 : index*step;
      const values = rows[index].values;
      marker.innerHTML = `<path d="M${x} 0V${height}" stroke="var(--axis)" stroke-dasharray="3 3"/>` +
        values.map((_,i) => `<circle cx="${x}" cy="${y(sum(values.slice(0,i+1)))}" r="4.5" stroke="white" stroke-width="2" fill="${lines[i]}"/>`).join('');
    }
  }
  customElements.define('visitors-chart',VisitorsChart);
})();
