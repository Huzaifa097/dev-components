(() => {
  if (customElements.get("customer-table")) return;
  const stylesheet = new URL("customer-table.css", document.currentScript.src);
  const paths = {
    chevron: "M4 7l4 4 4-4",
    sort: "M4 6h8q1 0 .5 1.4l-3.7 4q-.8.7-1.6 0l-3.7-4Q3 6 4 6",
    search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
    delete: "M3 5h18M9 5V3h6v2M5 5v16h14V5M10 9v8m4-8v8",
    edit: "M3 21h18M4 14 16 2l3 3L7 17H4z",
    more: "M12 4v.2M12 12v.2M12 20v.2",
    profile: "M5 21a7 7 0 0 1 14 0M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
    duplicate: "M4 7h12v14H4zM8 7V3h12v14h-4",
    invoice: "M3 12v8h18v-8M12 3v11m-4-4 4 4 4-4",
    archive: "M3 4h18v5H3zM5 9v11h14V9m-9 5h4",
    prev: "M20 12H4m7-7-7 7 7 7",
    next: "M4 12h16m-7-7 7 7-7 7",
  };
  function icon(key) {
    const size = ["sort", "chevron"].includes(key) ? 16 : 24;
    return `<svg class="${key === "search" ? "magnifier" : key}" aria-hidden="true" viewBox="0 0 ${size} ${size}"><path stroke-width="${key === "more" ? 3.6 : key === "chevron" ? 2 : 2}" d="${paths[key]}"/></svg>`;
  }
  const escape = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const purchases = ["Completed", "Waiting", "Processing"];
  const statuses = {
    "Delivery failed": "failed",
    Shipped: "shipped",
    "Delivery waiting": "pending",
    Confirmed: "confirmed",
  };
  const prices = [
    "All prices",
    "Under $1,000",
    "$1,000 – $2,999",
    "$3,000 and up",
  ];
  const currency = (n) => "$" + n.toLocaleString("de-DE");
  const dateFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
  const dot = (s) => `<i class="${s.toLowerCase()}"></i>`;
  const sortButton = (key, label) =>
    `<button data-sort="${key}">${label}${icon("sort")}</button>`;
  const filters = {
    price: prices[0],
    product: "All products",
    region: "All regions",
  };
  const pageSize = 12;
  class CustomerTable extends HTMLElement {
    #root = this.attachShadow({ mode: "open" });
    #rows = [];
    #selected = new Set();
    #filters = {};
    #page = 1;
    #key;
    #direction = 1;
    #archived = false;
    #visible = [];
    #trigger;
    #count;
    #frame;
    getEl = (s) => this.#root.querySelector(s);
    constructor() {
      super();
      this.#root.innerHTML = `<link rel="stylesheet" href="${escape(stylesheet.href)}">
 <section aria-label="Customers">
 <header><div><strong>Total Results</strong><div class="flex"><span class="total"></span><button class="link archiveLink" hidden></button></div></div>
 <div class="tools">${Object.entries(filters)
   .map(
     ([key, label]) =>
       `<button data-filter="${key}" aria-expanded="false"><span>${label}</span>${icon("chevron")}</button>`,
   )
   .join("")}
 <label class="search">${icon("search")}<input type="search" placeholder="Search" aria-label="Search customers"></label></div></header>
 <div class="scroll"><table aria-label="Customer purchases"><thead><tr>
 <th><div class="flex"><input type="checkbox" aria-label="Select page">${sortButton("name", "Customer name")}</div></th>
 <th>Purchase</th><th>Status</th><th>${sortButton("date", "Last updated")}</th><th>${sortButton("price", "Price")}</th><th>Actions</th></tr></thead><tbody></tbody></table></div>
 <footer></footer></section><div class="menu" hidden></div><dialog aria-labelledby="title"></dialog>`;
      this.getEl(".search input").oninput = () => this.#render(true);
      this.getEl(".archiveLink").onclick = () => {
        this.#archived = !this.#archived;
        this.#filters = {};
        this.getEl(".search input").value = "";
        this.#render(true);
      };
      this.getEl("th input").onchange = (e) => {
        for (const r of this.#visible) this.#select(r.id, e.target.checked);
        this.#sync();
      };
      this.#root.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        const { sort, filter, page, action } = button.dataset;
        if (page) {
          this.#page = Number(page);
          this.#render();
          this.getEl("nav [aria-current]")?.focus({ preventScroll: true });
        }
        if (sort) {
          this.#direction = sort === this.#key ? -this.#direction : 1;
          this.#key = sort;
          this.#render(true);
        }
        if (filter) {
          const options =
            filter === "price"
              ? prices
              : [filters[filter], ...new Set(this.#rows.map((r) => r[filter]))];
          this.#menu(
            button,
            options,
            this.#filters[filter] || options[0],
            (v) => {
              this.#filters[filter] = v === options[0] ? null : v;
              this.#render(true);
            },
          );
        }
        if (action) {
          const r = this.#visible[Number(button.closest("tr").dataset.index)];
          if (action === "purchase")
            this.#menu(
              button,
              purchases,
              r.purchase,
              (v) => {
                r.purchase = v;
                this.#change("purchase", r);
              },
              "purchase",
            );
          else if (action === "more")
            this.#menu(
              button,
              [
                "View profile",
                "Duplicate row",
                "Download invoice",
                r.archived ? "Restore customer" : "Archive customer",
              ],
              null,
              (_, i) =>
                this.#act(["profile", "duplicate", "invoice", "archive"][i], r),
              "actionsMenu",
            );
          else this.#act(action, r);
        }
      });
      this.#root.addEventListener("keydown", (e) => {
        const menu = this.getEl(".menu");
        if (menu.hidden) return;
        if (e.key === "Escape") {
          e.preventDefault();
          this.#close(true);
        }
        if (e.key === "Tab") this.#close(true);
        if (["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          const items = [...menu.children],
            index = items.indexOf(e.target);
          items[
            (index + (e.key === "ArrowUp" ? -1 : 1) + items.length) %
              items.length
          ].focus();
        }
      });
    }
    #anchor;
    #outside = (e) => {
      if (e.type === "scroll" && this.#trigger) {
        const { left, top } = this.#trigger.getBoundingClientRect();
        if (left === this.#anchor.left && top === this.#anchor.top) return;
      }
      if (
        !e.composedPath().includes(this.#trigger) &&
        !e.composedPath().includes(this.getEl(".menu"))
      )
        this.#close();
    };
    connectedCallback() {
      document.addEventListener("pointerdown", this.#outside);
      window.addEventListener("resize", this.#outside);
      window.addEventListener("scroll", this.#outside, true);
      this.getEl(".scroll").onscroll = this.#outside;
      this.#render();
    }
    disconnectedCallback() {
      document.removeEventListener("pointerdown", this.#outside);
      window.removeEventListener("resize", this.#outside);
      window.removeEventListener("scroll", this.#outside, true);
      cancelAnimationFrame(this.#frame);
      this.#close();
    }
    set rows(data) {
      if (
        !Array.isArray(data) ||
        new Set(data.map((r) => r.id)).size !== data.length ||
        data.some(
          (r) =>
            r.id == null ||
            !r.name ||
            !purchases.includes(r.purchase) ||
            !Object.hasOwn(statuses, r.status) ||
            !Number.isSafeInteger(r.price) ||
            r.price < 0 ||
            !Number.isFinite(Date.parse(r.date)),
        )
      )
        throw new TypeError("Invalid customer records or duplicate IDs");
      this.#rows = data.map((r) => ({ ...r }));
      this.#selected.clear();
      this.#filters = {};
      this.#archived = false;
      this.#count = undefined;
      this.#render(true);
    }
    get rows() {
      return this.#rows.map((r) => ({ ...r }));
    }
    set selection(ids) {
      this.#selected = new Set(ids);
      this.#sync();
    }
    get selection() {
      return [...this.#selected];
    }
    #select(id, on) {
      if (on) this.#selected.add(id);
      else this.#selected.delete(id);
    }
    #sync() {
      const all = this.getEl("th input");
      let checked = 0;
      this.#root.querySelectorAll("tbody input").forEach((el, i) => {
        el.checked = this.#selected.has(this.#visible[i].id);
        if (el.checked) checked++;
      });
      all.disabled = !this.#visible.length;
      all.checked = checked > 0 && checked === this.#visible.length;
      all.indeterminate = checked > 0 && !all.checked;
    }
    #animate(total) {
      cancelAnimationFrame(this.#frame);
      const start = performance.now(),
        from = this.#count ?? total;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tick = (now) => {
        const t =
          reduced || from === total
            ? 1
            : Math.min(1, Math.max(0, (now - start) / 260));
        this.#count = Math.round(total + (from - total) * (1 - t) ** 3);
        this.getEl(".total").textContent =
          this.#count + " customer" + (this.#count === 1 ? "" : "s");
        if (t < 1) this.#frame = requestAnimationFrame(tick);
      };
      tick(start);
    }
    #render(reset = false) {
      this.#close();
      const q = this.getEl(".search input").value.trim().toLowerCase();
      const { price, product, region } = this.#filters;
      const results = this.#rows.filter(
        (r) =>
          !!r.archived === this.#archived &&
          (!product || product === r.product) &&
          (!region || region === r.region) &&
          (!price ||
            price === prices[r.price < 1000 ? 1 : r.price < 3000 ? 2 : 3]) &&
          [r.name, r.product, r.region, r.status, r.purchase]
            .join(" ")
            .toLowerCase()
            .includes(q),
      );
      const key = this.#key;
      if (key)
        results.sort(
          (a, b) =>
            this.#direction *
            (key === "price"
              ? a.price - b.price
              : a[key].localeCompare(b[key])),
        );
      this.#root.querySelectorAll("[data-sort]").forEach((b) => {
        const active = b.dataset.sort === key;
        b.classList.toggle("asc", active && this.#direction === 1);
        if (active)
          b.closest("th").setAttribute(
            "aria-sort",
            this.#direction === 1 ? "ascending" : "descending",
          );
        else b.closest("th").removeAttribute("aria-sort");
      });
      this.#root.querySelectorAll("[data-filter]").forEach((b) => {
        const k = b.dataset.filter;
        b.querySelector("span").textContent = this.#filters[k] || filters[k];
      });
      const archive = this.getEl(".archiveLink");
      archive.hidden = !this.#archived && !this.#rows.some((r) => r.archived);
      archive.textContent = this.#archived ? "Show active" : "Archived";
      this.#animate(results.length);
      const pages = Math.max(1, Math.ceil(results.length / pageSize));
      const page = (this.#page = reset ? 1 : Math.min(pages, this.#page));
      this.#visible = results.slice((page - 1) * pageSize, page * pageSize);
      const body = this.getEl("tbody");
      body.innerHTML =
        this.#visible
          .map((r, i) => {
            const initials = r.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((s) => s[0])
              .join("")
              .toUpperCase();
            return `<tr data-index="${i}">
 <td><div class="person"><input type="checkbox" aria-label="Select ${escape(r.name)}"><span class="avatar ${i % 4 < 2 ? "blue" : ""}">${escape(initials)}</span><span>${escape(r.name)}</span></div></td>
 <td><button class="purchase" aria-expanded="false" data-action="purchase"><span class="choice">${dot(r.purchase)}${r.purchase}</span>${icon("chevron")}</button></td>
 <td><span class="status ${statuses[r.status]}">${r.status}</span></td>
 <td>${dateFormat.format(new Date(r.date))}</td><td><span class="price">${currency(r.price)}</span></td>
 <td><div class="actions">${["delete", "edit", "more"].map((a) => `<button data-action="${a}" aria-label="${a} ${escape(r.name)}" ${a === "more" ? 'aria-expanded="false"' : ""}>${icon(a)}</button>`).join("")}</div></td></tr>`;
          })
          .join("") ||
        '<tr><td class="empty" colspan="6">No matching customers</td></tr>';
      this.#visible.forEach((r, i) => {
        const row = body.rows[i];
        row.querySelector("input").onchange = (e) => {
          this.#select(r.id, e.target.checked);
          this.#sync();
        };
        if (r.avatar) {
          const fallback = row.querySelector(".avatar"),
            img = new Image();
          img.className = "avatar";
          img.alt = "";
          img.onerror = () => img.replaceWith(fallback);
          img.src = r.avatar;
          fallback.replaceWith(img);
        }
      });
      this.#sync();
      const nums = [];
      for (let n = 1; n <= pages; n++) {
        if (
          pages <= 7 ||
          n === 1 ||
          n === pages ||
          (page <= 4
            ? n <= 5
            : page >= pages - 3
              ? n >= pages - 4
              : Math.abs(page - n) <= 1)
        )
          nums.push(n);
        else if (nums.at(-1) !== null) nums.push(null);
      }
      this.getEl("footer").innerHTML =
        `<button class="edges" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>${icon("prev")}Previous</button><nav aria-label="Pages">${nums.map((n) => (n ? `<button data-page="${n}" ${n === page ? 'aria-current="page"' : ""}>${n}</button>` : "<span>...</span>")).join("")}</nav><button class="edges" data-page="${page + 1}" ${page === pages ? "disabled" : ""}>Next${icon("next")}</button>`;
    }
    #close(focus = false) {
      if (!this.#trigger) return;
      const b = this.#trigger;
      b.setAttribute("aria-expanded", "false");
      this.getEl(".menu").hidden = true;
      this.#trigger = null;
      if (focus) b.focus({ preventScroll: true });
    }
    #menu(b, options, current, select, type = "filter") {
      if (this.#trigger === b) return this.#close(true);
      this.#close();
      this.#trigger = b;
      b.setAttribute("aria-expanded", "true");
      const m = this.getEl(".menu"),
        rect = (this.#anchor = b.getBoundingClientRect());
      m.className = "menu " + type;
      m.style.minWidth = rect.width + "px";
      m.hidden = false;
      m.replaceChildren(
        ...options.map((label, i) => {
          const option = document.createElement("button");
          option.innerHTML =
            (type === "purchase"
              ? dot(label)
              : type === "actionsMenu"
                ? icon(["profile", "duplicate", "invoice", "archive"][i])
                : "") + escape(label);
          if (label === current) option.className = "selected";
          option.onclick = () => {
            this.#close(true);
            select(label, i);
          };
          return option;
        }),
      );
      m.style.left =
        Math.max(
          4,
          Math.min(
            innerWidth - m.offsetWidth - 6,
            type === "actionsMenu" ? rect.right - m.offsetWidth : rect.left,
          ),
        ) + "px";
      m.style.top =
        Math.max(
          4,
          rect.bottom + 4 + m.offsetHeight > innerHeight
            ? rect.top - m.offsetHeight - 4
            : rect.bottom + 4,
        ) + "px";
      if (b.matches(":focus-visible"))
        (m.querySelector(".selected") || m.firstChild).focus({
          preventScroll: true,
        });
    }
    #change(action, row) {
      this.#render();
      this.dispatchEvent(
        new CustomEvent("customer-change", {
          bubbles: true,
          detail: { action, row: { ...row } },
        }),
      );
    }
    #act(action, r) {
      if (action === "duplicate") {
        const copy = { ...r, id: crypto.randomUUID() };
        this.#rows.splice(this.#rows.indexOf(r) + 1, 0, copy);
        return this.#change(action, copy);
      }
      if (action === "archive") {
        r.archived = !r.archived;
        this.#selected.delete(r.id);
        return this.#change(action, r);
      }
      const fields = {
        name: "Customer name",
        product: "Product",
        region: "Region",
        purchase: "Purchase",
        status: "Status",
        date: "Last updated",
        price: "Price",
      };
      if (action === "invoice") {
        const lines = [
          "Invoice #" + r.id,
          ...Object.entries(fields).map(
            ([k, label]) =>
              label + " : " + (k === "price" ? "USD " + r.price : r[k]),
          ),
        ];
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([lines.join("\n")], { type: "text/plain" }),
        );
        a.download = "invoice-" + r.id + ".txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      const d = this.getEl("dialog");
      const profile = action === "profile",
        remove = action === "delete";
      const title = profile
        ? "Customer profile"
        : remove
          ? "Delete customer?"
          : "Edit customer";
      const content = profile
        ? "<dl>" +
          Object.entries(fields)
            .map(
              ([k, label]) =>
                `<dt>${label}</dt><dd>${escape(k === "price" ? currency(r.price) : r[k])}</dd>`,
            )
            .join("") +
          "</dl>"
        : remove
          ? `Remove ${escape(r.name)} from the table?`
          : Object.entries(fields)
              .map(([k, label]) => {
                const options =
                  k === "status"
                    ? Object.keys(statuses)
                    : k === "purchase"
                      ? purchases
                      : null;
                const input = options
                  ? `<select name="${k}">${options.map((v) => `<option ${r[k] === v ? "selected" : ""}>${v}</option>`).join("")}</select>`
                  : `<input required name="${k}" ${k === "price" ? 'type="number" min="0" max="999999999"' : k === "date" ? 'type="date"' : 'maxlength="60" pattern=".*\\S.*"'} value="${escape(r[k])}">`;
                return `<label>${label}${input}</label>`;
              })
              .join("");
      d.innerHTML = `<h2 id="title">${title}</h2><form>${content}<div class="flex end"><button type="button">${profile ? "Close" : "Cancel"}</button>${profile ? "" : `<button class="${remove ? "danger" : "primary"}">${remove ? "Delete" : "Save"}</button>`}</div></form>`;
      d.querySelector("button").onclick = () => d.close();
      d.querySelector("form").onsubmit = (e) => {
        const before = r.price;
        e.preventDefault();
        if (remove) {
          this.#rows.splice(this.#rows.indexOf(r), 1);
          this.#selected.delete(r.id);
        } else {
          const values = Object.fromEntries(new FormData(e.target));
          Object.assign(r, values, { price: Number(values.price) });
        }
        d.close();
        this.#change(action, r);
        const index = this.#visible.indexOf(r);
        if (
          index < 0 ||
          before === r.price ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const cell = this.getEl("tbody").rows[index].querySelector(".price");
        const start = performance.now();
        const update = (now) => {
          if (!cell.isConnected) return;
          const t = Math.max(0, Math.min(1, (now - start) / 260));
          cell.textContent = currency(
            Math.round(r.price + (before - r.price) * (1 - t) ** 3),
          );
          if (t < 1) requestAnimationFrame(update);
        };
        update(start);
      };
      d.showModal();
    }
  }
  customElements.define("customer-table", CustomerTable);
})();
