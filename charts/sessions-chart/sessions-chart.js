(() => {
  if (customElements.get("sessions-chart")) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mix = (a, b, t) => a + (b - a) * t;
  const countFormat = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  });
  const svgNS = "http://www.w3.org/2000/svg";

  function smoothPath(points) {
    const slopes = points.map(({ x, y }, i) => {
      const left = points[i - 1],
        right = points[i + 1];
      if (!left || !right) return 0;
      const a = (y - left.y) / (x - left.x || 1),
        b = (right.y - y) / (right.x - x || 1);
      return a * b > 0 ? (2 * a * b) / (a + b) : 0;
    });
    let path = "M" + points[0].x + " " + points[0].y;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        d = (b.x - a.x) / 3;
      path +=
        " C" +
        [
          a.x + d,
          a.y + slopes[i - 1] * d,
          b.x - d,
          b.y - slopes[i] * d,
          b.x,
          b.y,
        ].join(" ");
    }
    return path;
  }

  // Duplicate line anchors at the same coordinate when the number of bars changes.
  // Extra bars start or finish at zero height, keeping the curve continuous.
  function expand(points, length) {
    if (points.length === length) return points;
    return Array.from({ length }, (_, i) => {
      const index = Math.floor((i * points.length) / length);
      const point = points[index];
      return i === Math.ceil((index * length) / points.length)
        ? point
        : { ...point, width: 0, height: 0, opacity: 0 };
    });
  }

  class SessionsChart extends HTMLElement {
    constructor() {
      super();
      this.duration = 260;
      this.active = -1;
      this.lastWidth = 0;
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>
    :host{display:block;container-type:inline-size;--lime:#9ae600;--sky:#2b90ff;--muted:#737373}
    *{box-sizing:border-box}
    section{position:relative;height:365px;border-radius:16px;background:var(--surface,#f7f7f7);color:#0a0a0a;font:500 14px/20px var(--font,Inter,Arial,sans-serif);padding:16px;letter-spacing:0}
    header,footer,.value,button{display:flex;align-items:center;gap:8px}
    header{align-items:flex-start;justify-content:space-between}
    .caption,.label{color:var(--muted)}
    .value{font-size:25px;font-weight:500;line-height:30px;margin-top:4px;letter-spacing:0}
    em{font:500 14px/24px var(--font,Inter,Arial,sans-serif);color:#426712;background:#d9f99d;padding:0 6px;border-radius:6px}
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
    .plot{position:absolute;top:92px;left:60px;right:56px;height:198px}
    .plot>svg,.hits{position:absolute;inset:0;overflow:visible;width:100%;height:100%}
    .hits{display:flex}
    .hits button{-webkit-tap-highlight-color:transparent;background:none;flex:1;padding:0;min-width:0;border-radius:5px}
    .axis{fill:var(--axis,#a3a3a3);font-size:12px}
    .month{font-size:13px}
    footer{position:absolute;bottom:8px;left:8px;right:8px}
    footer>div{flex:1;min-width:0;background:white;border-radius:11px;padding:8px 10px;height:57px}
    .label{display:flex;align-items:center;gap:6px;font-weight:440;margin-bottom:1px}
    .label:before{content:'';width:12px;height:12px;border-radius:4px;background:var(--lime);flex:none}
    footer>div+div .label:before{background:var(--sky)}
    .label{font-size:13px}
    .caption{white-space:nowrap}
    .picker svg:last-child{transition:transform .16s}
    .picker:hover{border-color:#bbc9db}
    aside{max-height:210px;overflow:auto}
    aside:not([hidden]){animation:open .15s ease-out}
    @keyframes open{from{opacity:0;transform:translateY(-4px)}}
    em.negative{background:#ffccd4;color:#ae1235}
    .columns rect{transition:fill .14s}
    .columns rect.focus{fill:var(--active-lime,#80c400)}
    .columns rect.dim{fill:color-mix(in srgb,var(--lime) 34%,var(--surface,#f7f7f7))}
    .markers circle.focus{animation:pulse 1.25s infinite;stroke:var(--sky);stroke-opacity:.25}
    @keyframes pulse{50%{stroke-width:8}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

    @container(max-width:480px){section{font-size:12px;padding:14px 10px}.plot{left:44px;right:34px}.month{font-size:11px}.axis{font-size:10px}.picker{min-width:0;gap:4px;padding:5px}aside{right:10px}.label{font-size:11px;gap:4px}footer>div{padding:8px 6px}.label:before{width:9px;height:9px}.value{font-size:21px}}
    @container(max-width:350px){.label{font-size:10px}.picker svg:first-child{display:none}.caption{font-size:11px}}
    @container(max-width:365px){
      .picker{padding:4px;font-size:11px;gap:2px}
      .picker svg:first-child{display:none}
      .caption{font-size:10px}
      .value{gap:4px}
      em{font-size:11px;padding:0 4px}
    }
    </style>
    <section aria-label="Sessions and conversion">
      <header><div><div class="caption"></div><div class="value"><span></span><em></em></div></div>
      <button class="picker" aria-expanded="false" aria-controls="ranges"><svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 1.5v3M11 1.5v3M2 7h12"/></svg><span></span><svg viewBox="0 0 16 16"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg></button></header>
      <aside id="ranges" hidden></aside>
      <div class="plot"><svg aria-hidden="true">
      <g class="grid"></g><g class="columns" fill="var(--lime)"></g>
      <g fill="none" stroke-linejoin="round"><path class="halo" stroke="white" stroke-width="5"/><path class="line" stroke="var(--sky)" stroke-width="2.3"/></g>
      <g class="markers" fill="var(--sky)" stroke="white" stroke-width="1.6"></g>
      <g class="ticks"></g></svg><div class="hits"></div></div>
      <footer><div><div class="label">Sessions · total</div><span></span></div><div><div class="label"></div><span></span></div></footer>
    </section>`;
      this.el = (q) => root.querySelector(q);
      const picker = this.el(".picker"),
        menu = this.el("aside");
      this.toggle = (open) => {
        if (!this.range) return;
        menu.hidden = !open;
        picker.setAttribute("aria-expanded", String(open));
        if (open) this.highlight(-1);
      };
      picker.onclick = () => this.toggle(menu.hidden);
      this.outside = (e) => {
        if (!e.composedPath().includes(this)) {
          this.toggle(false);
          this.highlight(-1);
        }
      };
      root.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.toggle(false);
          this.highlight(-1);
          picker.focus();
        }
        if (e.key === "ArrowDown" && e.target === picker) {
          e.preventDefault();
          this.toggle(true);
          menu.querySelector("[aria-pressed=true]").focus();
        }
        if (
          e.target.parentNode === menu &&
          ["ArrowDown", "ArrowUp"].includes(e.key)
        ) {
          e.preventDefault();
          const delta = e.key === "ArrowDown" ? 1 : -1;
          menu.children[
            ([...menu.children].indexOf(e.target) +
              delta +
              menu.children.length) %
              menu.children.length
          ].focus();
        }
      });
      this.el("section").addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".hits,aside,.picker")) {
          this.highlight(-1);
          this.toggle(false);
        }
      });
      this.el(".hits").onpointerleave = (e) => {
        if (e.pointerType === "mouse") this.highlight(-1);
      };
      this.observer = new ResizeObserver(() => {
        const width = this.el(".plot").clientWidth;
        if (width !== this.lastWidth && this.range) this.layout(false);
      });
      picker.disabled = true;
      this.el(".hits").addEventListener("focusin", () => this.toggle(false));
      this.el("section").addEventListener("focusout", (e) => {
        if (!root.contains(e.relatedTarget)) this.toggle(false);
      });
    }
    connectedCallback() {
      if (Object.hasOwn(this, "periods")) {
        const periods = this.periods;
        delete this.periods;
        this.periods = periods;
      }
      if (this.range) {
        this.layout(false);
        this.highlight(-1, true);
      }
      this.observer.observe(this.el(".plot"));
      for (const event of ["pointerdown", "focusin"])
        document.addEventListener(event, this.outside);
    }
    disconnectedCallback() {
      cancelAnimationFrame(this.frame);
      cancelAnimationFrame(this.plotFrame);
      this.visibleNumbers = null;
      this.observer.disconnect();
      for (const event of ["pointerdown", "focusin"])
        document.removeEventListener(event, this.outside);
    }
    set periods(data) {
      if (!Array.isArray(data) || !data.length)
        throw new TypeError("Supply at least one period");
      for (const period of data) {
        if (
          !period.label ||
          !Array.isArray(period.rows) ||
          !period.rows.length ||
          period.rows.length > 31 ||
          (period.growth != null && !Number.isFinite(period.growth)) ||
          period.rows.some(
            (row) =>
              !row.label ||
              !Number.isSafeInteger(row.value) ||
              row.value < 0 ||
              !Number.isFinite(row.rate) ||
              row.rate < 0,
          )
        ) {
          throw new TypeError("Invalid period or chart row");
        }
      }
      this.el(".picker").disabled = false;
      this.data = structuredClone(data);
      this.choose(0);
    }
    choose(index) {
      if (!Number.isInteger(index) || !this.data?.[index])
        throw new RangeError("Unknown period");
      const range = (this.range = this.data[index]),
        menu = this.el("aside");
      this.el(".picker span").textContent = range.label;
      menu.replaceChildren(
        ...this.data.map(({ label }, i) => {
          const btn = document.createElement("button");
          btn.textContent = label;
          btn.setAttribute("aria-pressed", String(i === index));
          if (i === index)
            btn.insertAdjacentHTML(
              "beforeend",
              '<svg viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6"/></svg>',
            );
          btn.onclick = () => {
            this.el(".picker").focus();
            this.choose(i);
          };
          return btn;
        }),
      );
      this.toggle(false);
      const hits = this.el(".hits");
      hits.replaceChildren(
        ...range.rows.map(({ label, value, rate }, i) => {
          const btn = document.createElement("button");
          btn.setAttribute(
            "aria-label",
            label + ", " + value + " sessions, " + rate + "% conversion",
          );
          btn.onpointermove = (e) => {
            if (e.pointerType === "mouse" && menu.hidden) this.highlight(i);
          };
          btn.onfocus = () => {
            if (btn.matches(":focus-visible")) this.highlight(i);
          };
          btn.onblur = () => {
            if (this.active === i) this.highlight(-1);
          };
          btn.onclick = () => {
            this.toggle(false);
            this.highlight(i);
          };
          btn.onkeydown = (e) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
              e.preventDefault();
              hits.children[
                (i + (e.key === "ArrowRight" ? 1 : -1) + range.rows.length) %
                  range.rows.length
              ].focus();
            }
          };
          return btn;
        }),
      );
      const start = performance.now();
      this.layout(true, start);
      this.highlight(-1, true, start);
      this.dispatchEvent(
        new CustomEvent("period-change", {
          detail: { index, label: range.label },
          bubbles: true,
          composed: true,
        }),
      );
    }
    tween(key, start, enabled, paint) {
      cancelAnimationFrame(this[key]);
      const duration = this.duration;
      if (
        !enabled ||
        !this.isConnected ||
        reduced.matches ||
        !Number.isFinite(duration) ||
        duration <= 0
      ) {
        paint(1);
        return;
      }
      const tick = (now) => {
        const time = reduced.matches
          ? 1
          : Math.min(1, Math.max(0, (now - start) / duration));
        paint(1 - (1 - time) ** 3);
        if (time < 1) this[key] = requestAnimationFrame(tick);
      };
      tick(start);
    }

    highlight(index, force = false, start = performance.now()) {
      if (!this.range || (!force && this.active === index)) return;
      this.active = index;
      const { rows, growth } = this.range;
      const row = rows[index];
      const total = row ? row.value : rows.reduce((sum, r) => sum + r.value, 0);
      const rate = row
        ? row.rate
        : rows.reduce((sum, r) => sum + r.rate, 0) / rows.length;
      const badge = this.el("em"),
        caption = this.el(".caption");
      const count = this.el(".value span"),
        footer = this.el("footer>div>span"),
        average = this.el("footer>div+div>span");
      badge.hidden = !!row || growth == null;
      this.el("footer div+div .label").textContent =
        "Conversion · " + (row ? "this period" : "average");
      this.el("footer .label").textContent = row
        ? "Sessions · " + row.label
        : "Sessions · total";
      this.mark();
      const from = this.visibleNumbers;
      this.tween("frame", start, !!from, (t) => {
        const current = (this.visibleNumbers = {
          total: t === 1 ? total : mix(from.total, total, t),
          rate: t === 1 ? rate : mix(from.rate, rate, t),
          growth:
            t === 1 || growth == null || from.growth == null
              ? growth
              : mix(from.growth, growth, t),
        });
        count.textContent = footer.textContent = countFormat.format(
          current.total,
        );
        average.textContent = current.rate.toFixed(1) + "%";
        caption.textContent =
          (row ? row.label : "Sessions") +
          " · Conversion " +
          average.textContent;
        if (growth != null) {
          const pct = Number(current.growth.toFixed(1));
          badge.textContent = (pct > 0 ? "+" : "") + pct + "%";
          badge.classList.toggle("negative", pct < 0);
        }
      });
    }

    layout(animate, start = performance.now()) {
      const rows = this.range.rows;
      const width = (this.lastWidth = this.el(".plot").clientWidth);
      if (!width) return;
      const step = width / rows.length;
      const daily = rows.length > 12;
      const peak = Math.max(...rows.map((r) => r.value));
      const unit = daily ? 50 : 500;
      const max = Math.max(3 * unit, Math.ceil(peak / (3 * unit)) * 3 * unit);
      const top = Math.max(
        6,
        Math.ceil(Math.max(...rows.map((r) => r.rate)) / 3) * 3,
      );
      const barWidth = Math.min(34, step * (rows.length <= 6 ? 0.46 : 0.55));
      const target = rows.map((r, i) => ({
        x: step * (i + 0.5),
        width: barWidth,
        height: (r.value / max) * 162,
        y: 162 - (r.rate / top) * 162,
        opacity: 1,
      }));
      const old = this.scene;
      const slots = Math.max(target.length, old?.points.length || 0);
      const from = expand(old?.points || target, slots);
      const to = expand(target, slots);
      const grid = this.el(".grid"),
        ticks = this.el(".ticks");
      grid.replaceChildren();
      ticks.replaceChildren();
      const axes = [];
      for (let i = 0; i <= 3; i++) {
        const y = 162 - i * 54;
        const line = document.createElementNS(svgNS, "path");
        line.setAttribute("d", "M0 " + y + "H" + width);
        line.setAttribute("stroke", "#e4e9ed");
        line.setAttribute("stroke-dasharray", "4 4");
        grid.append(line);
        const pair = [-8, width + 8].map((x, column) => {
          const label = document.createElementNS(svgNS, "text");
          label.setAttribute("class", "axis");
          label.setAttribute("text-anchor", column ? "start" : "end");
          label.setAttribute("x", x);
          label.setAttribute("y", y + (i === 3 ? 9 : 4));
          grid.append(label);
          return label;
        });
        axes.push(pair);
      }
      const skip = Math.max(1, Math.ceil((daily ? 25 : 16) / step));
      const labels = [];
      rows.forEach((r, i) => {
        if (i % skip) return;
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("class", "axis month");
        text.setAttribute("y", 189);
        text.setAttribute("text-anchor", "middle");
        text.textContent = step < 23 && !daily ? r.label.slice(0, 1) : r.label;
        ticks.append(text);
        labels.push({ text, index: i });
      });
      const columns = this.el(".columns"),
        markers = this.el(".markers");
      const line = this.el(".line"),
        halo = this.el(".halo");
      const size = (n) => {
        while (columns.childElementCount < n) {
          columns.append(document.createElementNS(svgNS, "rect"));
          markers.append(document.createElementNS(svgNS, "circle"));
        }
        while (columns.childElementCount > n) {
          columns.lastChild.remove();
          markers.lastChild.remove();
        }
        this.slotCount = n;
        this.mark();
      };
      size(slots);
      this.tween("plotFrame", start, animate && !!old, (t) => {
        const points =
          t === 1
            ? target
            : to.map((end, i) => {
                const begin = from[i];
                return {
                  x: mix(begin.x, end.x, t),
                  width: mix(begin.width, end.width, t),
                  height: mix(begin.height, end.height, t),
                  y: mix(begin.y, end.y, t),
                  opacity: mix(begin.opacity, end.opacity, t),
                };
              });
        if (points.length !== this.slotCount) size(points.length);
        const ceiling = t === 1 ? max : mix(old.max, max, t);
        const percent = t === 1 ? top : mix(old.top, top, t);
        this.scene = { points, max: ceiling, top: percent };
        axes.forEach(([left, right], i) => {
          const v = (ceiling * i) / 3;
          left.textContent =
            v >= 1000 ? Number((v / 1000).toFixed(1)) + "K" : Math.round(v);
          right.textContent = Number(((percent * i) / 3).toFixed(1)) + "%";
        });
        points.forEach((p, i) => {
          const rect = columns.children[i],
            dot = markers.children[i];
          rect.setAttribute("x", p.x - p.width / 2);
          rect.setAttribute("y", 162 - p.height);
          rect.setAttribute("width", p.width);
          rect.setAttribute("height", p.height);
          rect.setAttribute("rx", Math.min(8, p.width / 2, p.height / 2));
          rect.setAttribute("opacity", p.opacity);
          dot.setAttribute("cx", p.x);
          dot.setAttribute("cy", p.y);
          dot.setAttribute("opacity", p.opacity);
        });
        labels.forEach(({ text, index }) => {
          const slot = Math.ceil((index * points.length) / rows.length);
          text.setAttribute("x", points[slot].x);
          text.setAttribute(
            "opacity",
            old && old.points.length !== rows.length ? t : 1,
          );
        });
        const d = smoothPath(points);
        line.setAttribute("d", d);
        halo.setAttribute("d", d);
      });
    }
    mark() {
      if (!this.slotCount) return;
      const columns = this.el(".columns").children,
        markers = this.el(".markers").children;
      const selected = Math.ceil(
        (this.active * this.slotCount) / this.range.rows.length,
      );
      for (let i = 0; i < this.slotCount; i++) {
        columns[i].classList.toggle("focus", i === selected);
        columns[i].classList.toggle("dim", selected >= 0 && i !== selected);
        markers[i].classList.toggle("focus", i === selected);
        markers[i].setAttribute(
          "r",
          i === selected ? 4.6 : this.range.rows.length > 12 ? 2 : 3,
        );
      }
    }
  }
  customElements.define("sessions-chart", SessionsChart);
})();
