(() => {
  if (customElements.get("earnings-chart")) return;
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const fullMonths =
    "January February March April May June July August September October November December".split(
      " ",
    );
  const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  class EarningsChart extends HTMLElement {
    #data = [];
    #index = 0;
    #active = -1;
    #frame = 0;
    #shown;
    #root = this.attachShadow({ mode: "open" });
    duration = 260;
    constructor() {
      super();
      this.#root.innerHTML = `
 <style>
 :host{display:block;container-type:inline-size}
 *{box-sizing:border-box}
 section{position:relative;background:var(--surface,#f7f7f7);color:#0a0a0a;font:500 14px/20px var(--font,Inter,Arial,sans-serif);border-radius:16px;height:329px;padding:16px}
 header,.summary,.switch{display:flex;align-items:center}
 header{justify-content:space-between;align-items:flex-start}
 .caption,.switch button{color:var(--muted,#737373)}
 .summary{margin-top:4px;gap:8px;font-size:25px;line-height:30px}
 .badge{background:#d9f99d;color:#426712;font-size:14px;line-height:24px;border-radius:6px;padding:0 6px}
 .negative{background:#ffccd4;color:#ae1235}
 button{appearance:none;cursor:pointer;border:none;font:inherit;background:none;padding:0;color:inherit;-webkit-tap-highlight-color:transparent}
 button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
 .switch{padding:4px;gap:2px}
 .switch button{padding:4px 10px;border-radius:6px;transition:color 150ms,background 160ms}
 .switch button:hover,.switch button[aria-pressed=true]{color:#0a0a0a}
 .switch button[aria-pressed=true]{background:white;box-shadow:0 1px 2px #0000000d}
 .plot{position:absolute;left:60px;right:16px;bottom:42px;height:187px;color:var(--axis,#a3a3a3)}
 .axis{position:absolute;right:calc(100% + 8px);transform:translateY(50%);font-size:12px}
 .bars{display:flex;height:100%}
 .column{flex:1;position:relative;border-radius:10px;min-width:0}
 .track,.fill{position:absolute;bottom:0;border-radius:inherit}
 .track{background:var(--track,#ebebeb);width:64%;left:18%;height:100%}
 .fill{left:0;width:100%;background:var(--lime,#9ae600);transition:height var(--bar-duration,500ms) cubic-bezier(.4,0,.2,1),opacity 160ms,background 160ms}
 .bars.inspect .column:not(.current) .fill{opacity:var(--inactive-opacity,.98)}
 .current .fill{background:var(--active,#80cc00)}
 .month{position:absolute;top:calc(100% + 12px);left:50%;transform:translateX(-50%);font-size:13px}
 .track::after{content:"";position:absolute;inset:-4px;border:2px solid var(--outline,#d4d4d4);border-radius:14px;pointer-events:none;opacity:0;transition:opacity 150ms}
 .current .track::after{opacity:1}
 @container(max-width:470px){.track::after{inset:-3px;border-radius:9px}}
 @container(max-width:470px){
 header{display:block}.switch{padding:0;margin-top:8px}
 .plot{left:44px;right:9px;height:159px;bottom:36px}
 .month,.axis{font-size:10px}.month{top:calc(100% + 7px)}
 .column{border-radius:6px}.axis{right:calc(100% + 4px)}
 }
 @container(max-width:365px){.month{font-size:9px}.switch button{padding-inline:7px}}
 @media(prefers-reduced-motion:reduce){*{transition:none!important}}
 </style>
 <section aria-label="Earnings">
 <header><div><div class="caption">Earned so far</div><div class="summary"><span class="amount"></span><span class="badge"></span></div></div>
 <div class="switch" role="group" aria-label="Earnings period"></div></header>
 <div class="plot"><div class="bars" role="group" aria-label="Monthly earnings"></div></div>
 </section>`;
      const plot = this.get(".plot");
      for (const n of [0, 3000, 5000, 10000]) {
        const tick = document.createElement("span");
        tick.className = "axis";
        tick.style.bottom = n / 120 + "%";
        tick.textContent = n ? "$" + n / 1000 + "K" : "$0";
        plot.append(tick);
      }
      const bars = this.get(".bars");
      months.forEach((label, i) => {
        const b = document.createElement("button");
        b.className = "column";
        b.innerHTML = `<span class="track"><span class="fill"></span></span><span class="month">${label}</span>`;
        b.onpointerenter = (e) => {
          if (e.pointerType === "mouse") this.#inspect(i);
        };
        b.onfocus = () => this.#inspect(i);
        b.onclick = () => this.#inspect(i);
        bars.append(b);
      });
      bars.onpointerleave = (e) => {
        if (e.pointerType !== "touch") this.#inspect(-1);
      };
      bars.onfocusout = (e) => {
        if (!bars.contains(e.relatedTarget)) this.#inspect(-1);
      };
      this.#root.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.#inspect(-1);
          this.get("[aria-pressed=true]")?.focus();
        }
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        const list = [...e.target.parentElement.children];
        const next =
          list[
            (list.indexOf(e.target) +
              list.length +
              (e.key === "ArrowRight" ? 1 : -1)) %
              list.length
          ];
        next.focus();
        if (next.parentElement === this.get(".switch")) next.click();
      });
    }
    get(selector) {
      return this.#root.querySelector(selector);
    }
    #outside = (e) => {
      if (!e.composedPath().includes(this.get(".bars"))) this.#inspect(-1);
    };
    connectedCallback() {
      document.addEventListener("pointerdown", this.#outside);
      if (this.#data.length) this.choose(this.#index);
    }
    disconnectedCallback() {
      document.removeEventListener("pointerdown", this.#outside);
      cancelAnimationFrame(this.#frame);
    }
    set periods(data) {
      if (
        !Array.isArray(data) ||
        !data.length ||
        data.some(
          (p) =>
            !p?.label ||
            !Number.isFinite(p.amount) ||
            !Number.isFinite(p.growth) ||
            !Array.isArray(p.values) ||
            p.values.length !== 12 ||
            p.values.some((v) => !Number.isFinite(v) || v < 0 || v > 12000),
        )
      )
        throw new TypeError(
          "Expected periods with an amount, growth and twelve values from 0 to 12000",
        );
      this.#data = data;
      this.get(".switch").replaceChildren(
        ...data.map((p, i) => {
          const b = document.createElement("button");
          b.textContent = p.label;
          b.onclick = () => this.choose(i);
          return b;
        }),
      );
      this.choose(0);
    }
    choose(i) {
      const p = this.#data[i];
      if (!p) throw new RangeError("Unknown period");
      this.#index = i;
      [...this.get(".switch").children].forEach((b, j) =>
        b.setAttribute("aria-pressed", String(i === j)),
      );
      [...this.get(".bars").children].forEach((b, j) => {
        b.querySelector(".fill").style.height = p.values[j] / 120 + "%";
        b.setAttribute(
          "aria-label",
          fullMonths[j] + " " + currency.format(p.values[j]),
        );
      });
      this.#inspect(-1, true);
    }
    #inspect(i, force = false) {
      const p = this.#data[this.#index];
      if (!p || (!force && this.#active === i)) return;
      this.#active = i;
      const bars = this.get(".bars");
      bars.classList.toggle("inspect", i >= 0);
      [...bars.children].forEach((b, j) =>
        b.classList.toggle("current", j === i),
      );
      this.get(".caption").textContent =
        i < 0 ? "Earned so far" : fullMonths[i];
      const growth = i < 0 ? p.growth : null;
      this.#animate(i < 0 ? p.amount : p.values[i], growth);
    }
    #animate(amount, growth) {
      cancelAnimationFrame(this.#frame);
      const start = performance.now();
      const from = this.#shown ?? { amount, growth };
      const badge = this.get(".badge"),
        number = this.get(".amount");
      badge.hidden = growth === null;
      const draw = (now) => {
        const t =
          !this.#shown || motion.matches || !(this.duration > 0)
            ? 1
            : Math.min(1, Math.max(0, (now - start) / this.duration));
        const mix = (a, b) => (t === 1 ? b : b + (a - b) * (1 - t) ** 3);
        const value = mix(from.amount, amount);
        const change =
          growth === null ? null : mix(from.growth ?? growth, growth);
        this.#shown = { amount: value, growth: change };
        number.textContent = currency.format(value);
        if (change !== null) {
          const pct = Number(change.toFixed(1));
          badge.textContent = (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%";
          badge.classList.toggle("negative", pct < 0);
        }
        if (t < 1) this.#frame = requestAnimationFrame(draw);
      };
      draw(start);
    }
  }
  customElements.define("earnings-chart", EarningsChart);
})();
