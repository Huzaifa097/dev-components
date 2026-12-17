(() => {
  const name = 'visitor-breakdown';
  if (customElements.get(name)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const template = document.createElement('template');
  template.innerHTML = `
    <style>
      :host {
        display: block;
        max-width: var(--breakdown-width, 448px);
        container-type: inline-size;
      }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      section {
        --surface: var(--breakdown-background, #f7f7f7);
        --accent: var(--breakdown-accent, #1565ff);
        --row: var(--breakdown-row-height, 36px);
        background: var(--surface);
        color: var(--breakdown-text, #141414);
        font: 400 14px/20px var(--breakdown-font, Inter, Arial, sans-serif);
        border-radius: 16px;
        overflow: hidden;
        position: relative;
      }
      header { display: flex; align-items: center; border-bottom: 1px solid #ebebeb; }
      [role=tablist] {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: stretch;
        overflow: auto hidden;
        scrollbar-width: none;
        padding-inline: 16px 24px;
        gap: 4px;
        mask-image: linear-gradient(to right, transparent, black 14px, black calc(100% - 24px), transparent);
      }
      [role=tablist]::-webkit-scrollbar { display: none; }
      button {
        font: inherit;
        color: inherit;
        cursor: pointer;
        border: none;
        background: transparent;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      [role=tab] {
        flex: none;
        white-space: nowrap;
        padding: 4px 10px 0;
        height: 40px;
        box-shadow: inset 0 -2px transparent;
        transition: color 150ms, box-shadow 150ms;
      }
      [role=tab]:hover, [aria-selected=true] { color: var(--accent); }
      [aria-selected=true] { box-shadow: inset 0 -2px var(--accent); font-weight: 500; }
      button:focus-visible, [role=tabpanel]:focus-visible { outline: 2px solid var(--accent); outline-offset: -3px; }
      .title {
        flex: none;
        padding: 4px 16px 0 10px;
        text-transform: uppercase;
        letter-spacing: .8px;
        font-size: 12px;
        font-weight: 500;
        color: var(--breakdown-muted, #999);
      }
      .window { overflow: hidden; transition: height var(--duration) ease-out; }
      ul { margin: 0; padding: 12px 8px 8px; list-style: none; display: grid; gap: 4px; }
      li {
        position: relative;
        isolation: isolate;
        display: flex;
        align-items: center;
        gap: 8px;
        justify-content: space-between;
        height: var(--row);
        padding: 0 10px;
        border-radius: 8px;
        transition: background-color 140ms;
      }
      li::before {
        content: '';
        position: absolute;
        inset: 0 auto 0 0;
        width: var(--width);
        border-radius: inherit;
        z-index: -1;
        background: var(--breakdown-bar, #dce8f8);
        transition: filter 150ms;
      }
      @media (hover:hover) {
        li:hover { background: #80808009; }
        li:hover::before { filter: saturate(1.35) brightness(.97); }
      }
      li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      strong { flex: none; font-weight: 500; font-variant-numeric: tabular-nums; }
      .collapsed .window { mask-image: linear-gradient(black calc(100% - 48px), transparent calc(100% - 5px)); }
      .toggle {
        position: absolute;
        left: 50%;
        transform: translateX(-50%);
        bottom: 0;
        height: 44px;
        width: 48px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .toggle span {
        display: grid;
        place-items: center;
        background: #fff;
        color: #666;
        border-radius: 20px;
        width: 40px;
        height: 20px;
        border: 1px solid #e8e8e8;
        box-shadow: 0 1px 2px #0000000a;
        transition: box-shadow 150ms;
      }
      .toggle:hover span { box-shadow: 0 1px 4px #0002; }
      svg { transition: transform var(--duration); }
      [aria-expanded=true] svg { transform: rotate(180deg); }
      .contrast { --accent: #004dc4; --breakdown-muted: #555; }
      .contrast .window { mask-image: none; }
      .collapsed li[data-edge] span { max-width: calc(50% - 22px); }
      @container (max-width: 370px) {
        [role=tablist] { padding-inline: 10px 24px; gap: 0; }
        [role=tab] { padding-inline: 8px; }
        .title { padding-inline: 6px 10px; font-size: 11px; }
      }
      @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
    </style>
    <section hidden>
      <header>
        <div role="tablist"></div>
        <span class="title"></span>
      </header>
      <div id="panel" role="tabpanel" tabindex="0" class="window"><ul></ul></div>
      <button class="toggle" type="button" aria-controls="panel">
        <span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>
        </svg></span>
      </button>
    </section>`;

  class VisitorBreakdown extends HTMLElement {
    #groups = [];
    #index = 0;
    #open = false;
    #frame;
    #shown = [];
    #config = { title: 'Visitors', limit: 5, duration: 260, decimals: 0, locale: 'en-US', highContrast: false };
    #root = this.attachShadow({mode: 'open'});
    #tabs;
    #list;
    #toggle;
    #observer = new ResizeObserver(() => this.#reveal(false));

    constructor() {
      super();
      this.#root.append(template.content.cloneNode(true));
      this.#tabs = this.#root.querySelector('[role=tablist]');
      this.#list = this.#root.querySelector('ul');
      this.#toggle = this.#root.querySelector('.toggle');
      this.#toggle.onclick = () => this.#expand(!this.#open);
      this.#root.addEventListener('keydown', event => {
        if (event.key === 'Escape' && this.#open) this.#expand(false);
      });
      this.#tabs.onkeydown = event => {
        const count = this.#groups.length;
        const target = {
          ArrowRight: (this.#index + 1) % count, ArrowLeft: (this.#index + count - 1) % count,
          Home: 0, End: count - 1
        }[event.key];
        if (!Number.isInteger(target)) return;
        event.preventDefault();
        this.selectedIndex = target;
        this.#tabs.children[target].focus({preventScroll:true});
      };
      this.#tabs.onwheel = event => {
        if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
        const before = this.#tabs.scrollLeft;
        this.#tabs.scrollLeft += event.deltaY;
        if (this.#tabs.scrollLeft !== before) event.preventDefault();
      };
    }

    connectedCallback() {
      for (const key of ['options','groups','selectedIndex']) {
        if (!Object.hasOwn(this,key)) continue;
        const value = this[key];
        delete this[key];
        this[key] = value;
      }
      this.#observer.observe(this.#tabs);
      this.#render(false);
    }

    disconnectedCallback() {
      cancelAnimationFrame(this.#frame);
      this.#observer.disconnect();
    }

    set options(settings) {
      const config = {...this.#config,...settings};
      if (!Number.isInteger(config.limit) || config.limit < 1 || !Number.isFinite(config.duration) ||
          config.duration < 0 || !Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 6) {
        throw new RangeError('Invalid row limit, duration or precision');
      }
      new Intl.NumberFormat(config.locale);
      this.#config = config;
      this.#render(true);
    }

    set groups(groups) {
      if (!Array.isArray(groups) || !groups.length) throw new TypeError('Supply at least one group');
      this.#groups = groups.map(({label, rows}) => {
        if (!label || !Array.isArray(rows) || !rows.length ||
            rows.some(row => !Array.isArray(row) || !row[0] || !Number.isFinite(row[1]) || row[1] < 0)) {
          throw new TypeError('Each group needs a label and [label, nonnegative count] rows');
        }
        const total = rows.reduce((sum, row) => sum + row[1], 0);
        if (!Number.isFinite(total)) throw new RangeError('Group total exceeds numeric range');
        const max = rows.reduce((peak, row) => Math.max(peak,row[1]), 0);
        return {label, rows: rows.map(([text,count]) => ({
          text, share: total ? count/total : 0, width: max ? count/max : 0
        }))};
      });
      if (this.#index >= groups.length) this.#index = 0;
      const focused = this.#tabs.contains(this.#root.activeElement);
      this.#tabs.replaceChildren(...this.#groups.map(({label},i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = 'tab-' + i;
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-controls','panel');
        tab.textContent = label;
        tab.onclick = () => { this.selectedIndex = i; };
        return tab;
      }));
      this.#render(true);
      if (focused) this.#tabs.children[this.#index].focus({preventScroll:true});
    }

    get selectedIndex() { return this.#index; }
    set selectedIndex(index) {
      if (!Number.isInteger(index) || !this.#groups[index]) throw new RangeError('Unknown tab');
      if (index === this.#index) return;
      this.#index = index;
      this.#open = false;
      this.#render(true);
      this.#emit('change');
    }

    #emit(type) {
      const detail = {index:this.#index, label:this.#groups[this.#index].label, expanded:this.#open};
      this.dispatchEvent(new CustomEvent('breakdown-' + type,{detail,bubbles:true,composed:true}));
    }

    #reveal(animate) {
      const tab = this.#tabs.children[this.#index];
      if (!tab) return;
      const bounds = this.#tabs.getBoundingClientRect();
      const item = tab.getBoundingClientRect();
      const gap = item.left < bounds.left + 12 ? item.left - bounds.left - 12 :
        Math.max(0,item.right - bounds.right + 22);
      if (gap) this.#tabs.scrollBy({left:gap,behavior:animate && !reduced.matches ? 'smooth' : 'instant'});
    }

    #expand(open) {
      this.#open = open;
      this.#layout();
      this.#emit('toggle');
    }

    #layout() {
      const {limit,highContrast} = this.#config;
      const count = this.#list.children.length;
      const overflow = count > limit;
      if (!overflow) this.#open = false;
      const collapsed = overflow && !this.#open;
      this.#root.querySelector('section').classList.toggle('collapsed',collapsed && !highContrast);
      this.#toggle.hidden = !overflow;
      this.#toggle.setAttribute('aria-expanded',String(this.#open));
      this.#toggle.setAttribute('aria-label',this.#open ? 'Show fewer rows' : 'Show all rows');
      const visible = collapsed ? limit : count;
      const space = overflow && (!collapsed || highContrast) ? 36 : 0;
      this.#list.parentElement.style.height = `calc(${visible} * (var(--row) + 4px) + ${16+space}px)`;
      [...this.#list.children].forEach((node,i) => {
        node.toggleAttribute('data-edge',i === visible-1);
        node.setAttribute('aria-hidden',String(i >= visible));
      });
    }

    #render(animate) {
      const group = this.#groups[this.#index];
      if (!group) return;
      const {title, duration, decimals, locale, highContrast} = this.#config;
      const section = this.#root.querySelector('section');
      section.hidden = false;
      section.classList.toggle('contrast',highContrast);
      section.style.setProperty('--duration', duration + 'ms');
      this.#root.querySelector('.title').textContent = title;
      this.#tabs.setAttribute('aria-label',title);
      [...this.#tabs.children].forEach((tab,i) => {
        tab.tabIndex = i === this.#index ? 0 : -1;
        tab.setAttribute('aria-selected',String(i === this.#index));
      });
      this.#list.parentElement.setAttribute('aria-labelledby','tab-' + this.#index);
      this.#reveal(animate);
      const nodes = group.rows.map(({text}) => {
        const item = document.createElement('li');
        item.innerHTML = '<span></span><strong></strong>';
        item.firstChild.textContent = text;
        item.firstChild.title = text;
        return item;
      });
      this.#list.replaceChildren(...nodes);
      this.#layout();
      const format = new Intl.NumberFormat(locale,{
        style:'percent',minimumFractionDigits:decimals,maximumFractionDigits:decimals
      });
      cancelAnimationFrame(this.#frame);
      const from = this.#shown;
      const paint = t => {
        this.#shown = group.rows.map((row,i) => {
          const start = from[i] ?? {share:0,width:0};
          const share = t === 1 ? row.share : start.share + (row.share-start.share)*t;
          const width = t === 1 ? row.width : start.width + (row.width-start.width)*t;
          nodes[i].style.setProperty('--width',width*100 + '%');
          nodes[i].lastChild.textContent = format.format(share);
          return {share,width};
        });
      };
      if (!animate || !from.length || !this.isConnected || !duration || reduced.matches) return paint(1);
      const start = performance.now();
      const tick = now => {
        const time = reduced.matches ? 1 : Math.min(1,Math.max(0,(now-start)/duration));
        paint(1-(1-time)**3);
        if (time < 1) this.#frame = requestAnimationFrame(tick);
      };
      paint(0);
      this.#frame = requestAnimationFrame(tick);
    }
  }
  customElements.define(name,VisitorBreakdown);
})();
