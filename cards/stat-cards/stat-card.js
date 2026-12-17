(() => {
  if (customElements.get("stat-card")) return;
  const dollar =
    '<path d="M14.5 9.5H11a1.25 1.25 0 0 0 0 2.5h2a1.25 1.25 0 0 1 0 2.5H9.5M12 8v1.5m0 5V16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"/>';
  const icons = {
    revenue: `<circle cx="14.5" cy="9.5" r="6.5" fill="none" stroke="white" stroke-width="2"/><g transform="translate(-2 2)"><circle cx="12" cy="12" r="7"/>${dollar}</g>`,
    orders:
      '<path d="M7 9l2.5-5M17 9l-2.5-5M3.5 10h17" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/><path fill-rule="evenodd" d="M3.5 10h17l-1.1 9q-.2 1.2-1.6 1.2H6.2q-1.4 0-1.6-1.2zM7 12v4h1.6v-4zm4.2 0v4h1.6v-4zm4.2 0v4H17v-4z"/>',
    customers:
      '<circle cx="10" cy="7.5" r="5.5"/><path d="M2 21c0-10 16-10 16 0zm14-17c6 0 6 9 0 9q4-4.5 0-9m0 10q6 0 6 7h-2.4q0-4-3.6-7"/>',
    refunds: `<g stroke="white" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8.2 8.2 0 1 1 1.6 7L4 15m0 3v-3h3"/></g><g color="white">${dollar}</g>`,
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  class StatCard extends HTMLElement {
    #root = this.attachShadow({ mode: "open" });
    #target;
    #current = { value: 0, change: 0 };
    #frame;
    #format;
    duration = 260;
    constructor() {
      super();
      this.#root.innerHTML = `<style>
 :host{display:block;container-type:inline-size;min-width:0}
 *{box-sizing:border-box}
 article{position:relative;background:var(--surface,#f7f7f7);padding:16px 16px 8px;border-radius:16px;color:var(--muted,#737373);font:500 14px/20px var(--font,Inter,Arial,sans-serif);overflow-wrap:anywhere}
 header,footer,.trend,.icon,button{display:flex;align-items:center}
 header,footer{justify-content:space-between}
 header{align-items:flex-start;margin-bottom:18px}
 .icon{width:40px;height:40px;border-radius:10px;justify-content:center;background:linear-gradient(var(--start),var(--end));color:var(--end)}
 .revenue{--start:#2b7fff;--end:#155dfc}
 .orders{--start:#ff8904;--end:#ff6900}
 .customers{--start:#ad46ff;--end:#9810fa}
 .refunds{--start:#f6339a;--end:#e60076}
 button{color:inherit;background:none;border:0;padding:6px;margin:-6px;cursor:pointer;border-radius:50%;transition:color .15s}
 button:hover,button[aria-expanded=true]{color:#222}
 button:focus-visible{outline:2px solid #155dfc}
 .tip{position:absolute;right:12px;top:44px;max-width:min(220px,calc(100% - 24px));padding:8px 10px;background:#222;color:white;box-shadow:0 3px 8px #0002;font-size:13px;line-height:18px;border-radius:9px;z-index:1}
 h2{font:inherit;margin:0}
 .value,.trend{font-variant-numeric:tabular-nums}
 .value{font-size:clamp(24px,10.6cqi,32px);line-height:40px;margin-top:4px;color:var(--ink,#0a0a0a)}
 footer{background:white;box-shadow:0 1px 2px #0000000a;margin:16px -8px 0;padding:6px 6px 6px 10px;border-radius:10px;gap:6px;font-weight:400}
 .trend{border-radius:99px;padding:2px 8px 2px 4px;gap:4px;font-weight:500;background:#d8f999;color:#3c6300;white-space:nowrap}
 .down{background:#ffccd3;color:#ae0031}
 .down svg{transform:rotate(180deg)}
 .flat{background:#eee;color:#555;padding-inline:8px}.flat svg{display:none}
 @media(prefers-reduced-motion:reduce){button{transition:none}}
 </style>
 <article aria-labelledby="metric">
 <header><span class="icon"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="white"></svg></span>
 <button type="button" aria-expanded="false" aria-describedby="help" aria-controls="help"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.33" fill="currentColor"/><circle cx="10" cy="6.7" r="1" fill="white"/><path stroke="white" stroke-width="1.6" d="M10 9v5"/></svg></button>
 <div class="tip" id="help" role="tooltip" hidden></div></header>
 <h2 id="metric"></h2><div class="value"></div>
 <footer><span class="period"></span><span class="trend" role="img"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="currentColor"/><path d="M8 10.4V5.6M6.1 7.5 8 5.6l1.9 1.9" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/></svg><span></span></span></footer>
 </article>`;
      const b = this.#el("button");
      b.onpointerenter = (e) => {
        if (e.pointerType === "mouse") this.#show(true);
      };
      b.onpointerleave = () => {
        if (!this.#pinned) this.#show(false);
      };
      b.onfocus = () => {
        if (b.matches(":focus-visible")) this.#show(true);
      };
      b.onblur = () => this.#show(false);
      b.onclick = () => {
        this.#pinned = !this.#pinned;
        this.#show(this.#pinned);
      };
    }
    #el(selector) {
      return this.#root.querySelector(selector);
    }
    #pinned = false;
    #dismiss = (e) => {
      if (
        e.key === "Escape" ||
        (e.type === "pointerdown" &&
          !e.composedPath().includes(this.#el("button")))
      )
        this.#show(false);
    };
    #show(open) {
      this.#el("button").setAttribute("aria-expanded", String(open));
      this.#el(".tip").hidden = !open;
      if (!open) this.#pinned = false;
      for (const event of ["pointerdown", "keydown"])
        document[open ? "addEventListener" : "removeEventListener"](
          event,
          this.#dismiss,
        );
    }
    connectedCallback() {
      if (this.#target) this.#animate();
    }
    disconnectedCallback() {
      cancelAnimationFrame(this.#frame);
      this.#show(false);
    }
    get data() {
      return this.#target && { ...this.#target };
    }
    set data(item) {
      if (
        !item?.label ||
        !Object.hasOwn(icons, item.icon) ||
        !Number.isFinite(item.value) ||
        !Number.isFinite(item.change)
      )
        throw new TypeError(
          "Expected a label, supported icon, numeric value and signed change",
        );
      this.#format = new Intl.NumberFormat(
        "en-US",
        item.currency
          ? { style: "currency", currency: item.currency }
          : { maximumFractionDigits: 0 },
      );
      this.#target = { ...item };
      this.#el(".icon").className = "icon " + item.icon;
      this.#el(".icon svg").innerHTML = icons[item.icon];
      this.#el("h2").textContent = item.label;
      this.#el("button").setAttribute("aria-label", "About " + item.label);
      this.#el(".tip").textContent = item.info || item.label;
      this.#el(".period").textContent = item.period || "From last month";
      if (this.isConnected) this.#animate();
    }
    #animate() {
      cancelAnimationFrame(this.#frame);
      const from = this.#current,
        target = this.#target,
        start = performance.now(),
        duration = this.duration;
      const amount = this.#el(".value"),
        badge = this.#el(".trend");
      const tick = (now) => {
        const t =
          reduced.matches || !Number.isFinite(duration) || duration <= 0
            ? 1
            : Math.max(0, Math.min(1, (now - start) / duration));
        const mix = (k) =>
          t === 1
            ? target[k]
            : target[k] + (from[k] - target[k]) * (1 - t) ** 3;
        const value = mix("value"),
          change = mix("change");
        this.#current = { value, change };
        amount.textContent = this.#format.format(value);
        const direction = change < 0 ? "down" : change > 0 ? "up" : "flat";
        const text = percent.format(Math.abs(change)) + "%";
        badge.className = "trend " + direction;
        badge.lastElementChild.textContent = text;
        badge.setAttribute(
          "aria-label",
          direction === "flat" ? "No change" : direction + " " + text,
        );
        if (t < 1) this.#frame = requestAnimationFrame(tick);
      };
      tick(start);
    }
  }
  customElements.define("stat-card", StatCard);
})();
