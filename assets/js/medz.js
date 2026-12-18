/* Medz storefront: icons, header, cart, cards, catalogue pages, detail pages, checkout, orders. */
(function () {
  "use strict";

  const CFG = window.MEDZ_CONFIG || {};
  const SPRITE = "assets/icons.svg";
  const CART_KEY = "medz.cart.v1";
  const ORDERS_KEY = "medz.orders.v1";
  const ADDR_KEY = "medz.address.v1";
  const catalog = window.MEDZ_CATALOG || [];
  const byId = Object.fromEntries(catalog.map((p) => [p.id, p]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN", Number(n) % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  const icon = (name, cls = "i") => `<svg class="${cls}" aria-hidden="true"><use href="${SPRITE}#${name}"></use></svg>`;
  const isTest = (p) => p.kind === "test" || p.kind === "pkg";
  const off = (p) => (p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  window.medzIcon = icon;

  /* ---------- config-driven bits (hidden when empty) ---------- */
  $$("[data-cfg]").forEach((el) => {
    const v = CFG[el.dataset.cfg];
    if (!v || (Array.isArray(v) && !v.length)) { el.hidden = true; return; }
    if (el.dataset.cfgText !== undefined) el.textContent = (el.dataset.cfgText || "") + v;
  });
  const wa = (msg) => CFG.WHATSAPP ? `https://wa.me/${CFG.WHATSAPP}?text=${encodeURIComponent(msg || "Hi Medz")}` : "";
  $$("[data-wa]").forEach((a) => { if (CFG.WHATSAPP) a.href = wa(a.dataset.wa); else a.hidden = true; });
  $$("[data-tel]").forEach((a) => { if (CFG.SUPPORT_PHONE) { a.href = "tel:" + CFG.SUPPORT_PHONE.replace(/\s/g, ""); const t = a.querySelector("[data-tel-text]"); if (t) t.textContent = CFG.SUPPORT_PHONE; } else a.hidden = true; });
  $$("[data-mail]").forEach((a) => { if (CFG.SUPPORT_EMAIL) { a.href = "mailto:" + CFG.SUPPORT_EMAIL; const t = a.querySelector("[data-mail-text]"); if (t) t.textContent = CFG.SUPPORT_EMAIL; } else a.hidden = true; });
  $$("[data-city]").forEach((el) => (el.textContent = CFG.CITY || "your city"));
  const lic = $("[data-licences]");
  if (lic) {
    const bits = [];
    if (CFG.DRUG_LICENCE) bits.push("Drug licence: " + CFG.DRUG_LICENCE);
    if (CFG.GSTIN) bits.push("GSTIN: " + CFG.GSTIN);
    if (CFG.PHARMACIST) bits.push("Registered pharmacist: " + CFG.PHARMACIST);
    (CFG.LAB_PARTNERS || []).forEach((l) => bits.push(`${l.name} (NABL ${l.nabl})`));
    if (CFG.ADDRESS) bits.push(CFG.ADDRESS);
    if (bits.length) lic.textContent = bits.join("  |  "); else lic.hidden = true;
  }

  /* ---------- cart ---------- */
  let cart = store.get(CART_KEY, {});
  Object.keys(cart).forEach((id) => { if (!byId[id]) delete cart[id]; });
  const qty = (id) => cart[id] || 0;
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  function setQty(id, n) {
    const p = byId[id];
    if (n <= 0) delete cart[id]; else cart[id] = Math.min(n, isTest(p) ? 5 : 20);
    store.set(CART_KEY, cart);
    syncAll();
  }
  function cartLines() { return Object.keys(cart).map((id) => ({ p: byId[id], n: cart[id] })).filter((x) => x.p); }
  function totals(lines) {
    const mrp = lines.reduce((a, { p, n }) => a + (p.mrp || p.price) * n, 0);
    const items = lines.reduce((a, { p, n }) => a + p.price * n, 0);
    const goods = lines.filter(({ p }) => !isTest(p)).reduce((a, { p, n }) => a + p.price * n, 0);
    const delivery = goods > 0 && goods < (CFG.FREE_DELIVERY_ABOVE || 0) ? (CFG.DELIVERY_FEE || 0) : 0;
    return { mrp, items, save: mrp - items, delivery, total: Math.round((items + delivery) * 100) / 100 };
  }
  window.medzCart = { lines: cartLines, totals, clear() { cart = {}; store.set(CART_KEY, cart); syncAll(); } };

  function controlHTML(p) {
    const n = qty(p.id);
    const label = isTest(p) ? "Book" : "Add";
    if (!n) return `<button class="add" data-add="${p.id}" aria-label="${label} ${esc(p.name)}">${icon("plus")}${label}</button>`;
    return `<div class="stepper" role="group" aria-label="Quantity of ${esc(p.name)}">
      <button data-dec="${p.id}" aria-label="Remove one">${icon("minus")}</button><span class="num" aria-live="polite">${n}</span>
      <button data-inc="${p.id}" aria-label="Add one">${icon("plus")}</button></div>`;
  }
  const ctrl = (p) => `<div data-ctrl="${p.id}">${controlHTML(p)}</div>`;
  function syncControls() { $$("[data-ctrl]").forEach((el) => { const p = byId[el.dataset.ctrl]; if (p) el.innerHTML = controlHTML(p); }); }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-add],[data-inc],[data-dec]");
    if (!t) return;
    e.preventDefault();
    const id = t.dataset.add || t.dataset.inc || t.dataset.dec;
    const p = byId[id];
    if (!p) return;
    if (t.dataset.add) { setQty(id, 1); toast(`${isTest(p) ? "Added to bookings" : "Added to cart"}: ${p.short || p.name}`, true); }
    else if (t.dataset.inc) setQty(id, qty(id) + 1);
    else setQty(id, qty(id) - 1);
    const box = $(`[data-ctrl="${id}"]`);
    if (box && document.activeElement === document.body) {
      const next = box.querySelector(!qty(id) ? "[data-add]" : t.dataset.dec ? "[data-dec]" : "[data-inc]");
      next && next.focus({ preventScroll: true });
    }
  });

  /* ---------- header ---------- */
  const header = $(".header");
  if (header) { const f = () => header.classList.toggle("is-stuck", scrollY > 4); f(); addEventListener("scroll", f, { passive: true }); }
  function syncHeader() {
    const n = count();
    $$("[data-cart-count]").forEach((el) => { el.textContent = n; el.hidden = !n && el.closest(".tabbar") !== null; });
    $$("[data-open-cart]").forEach((b) => b.setAttribute("aria-label", `Cart, ${n} item${n === 1 ? "" : "s"}`));
  }
  const user = store.get("user", null);
  const loggedIn = !!(user && localStorage.getItem("token"));
  if (loggedIn) $$("[data-auth-link]").forEach((a) => { a.href = "profile.html"; a.textContent = user.name ? user.name.split(" ")[0] : "Account"; });

  /* ---------- sheets ---------- */
  const scrim = $(".sheet-scrim");
  let openSheet = null, lastFocus = null;
  function open(el) {
    if (!el) return;
    lastFocus = document.activeElement; openSheet = el;
    el.classList.add("is-open"); el.removeAttribute("inert");
    scrim && scrim.classList.add("is-open");
    document.body.style.overflow = "hidden";
    const f = el.querySelector("button, a, input"); f && f.focus();
  }
  function close() {
    if (!openSheet) return;
    openSheet.classList.remove("is-open"); openSheet.setAttribute("inert", "");
    scrim && scrim.classList.remove("is-open");
    document.body.style.overflow = "";
    openSheet = null; lastFocus && lastFocus.focus();
  }
  $$("[data-open-cart]").forEach((b) => b.addEventListener("click", () => {
    if (location.pathname.endsWith("cart.html")) return;
    renderDrawer(); open($(".drawer"));
  }));
  $$("[data-open-menu]").forEach((b) => b.addEventListener("click", () => open($(".mnav"))));
  $$("[data-close]").forEach((b) => b.addEventListener("click", close));
  scrim && scrim.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  // phone: drag the cart sheet down to close
  (function () {
    const drawer = $(".drawer"); if (!drawer) return;
    const handle = $(".drawer-head", drawer), phone = matchMedia("(max-width: 760px)");
    let y0 = null, dy = 0;
    handle.addEventListener("pointerdown", (e) => { if (!phone.matches || e.target.closest("button")) return; y0 = e.clientY; dy = 0; drawer.style.transition = "none"; handle.setPointerCapture(e.pointerId); });
    handle.addEventListener("pointermove", (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); drawer.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 === null) return; y0 = null; drawer.style.transition = ""; drawer.style.transform = ""; if (dy > 110) close(); };
    handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
  })();

  const thumb = (p) => p.img ? `<img src="${p.img}" alt="">` : icon(p.icon || (p.kind === "pkg" ? "clipboard-list" : p.kind === "test" ? "test-tube" : "package"));
  const sub = (p) => p.size ? esc(p.size) : p.kind === "pkg" ? p.tests + "+ tests" : "Home sample collection";
  function linesHTML(lines, withCtrl) {
    return lines.map(({ p, n }) => `<div class="drawer-row">
      <div class="drawer-thumb">${thumb(p)}</div>
      <div><h4>${esc(p.name)}</h4><p>${sub(p)}</p><p class="num"><b style="color:var(--ink)">${inr(p.price * n)}</b>${withCtrl ? "" : ` × ${n}`}</p></div>
      ${withCtrl ? ctrl(p) : ""}</div>`).join("");
  }
  function sumHTML(t) {
    return `<div class="sum"><span>Item total (MRP)</span><span class="num">${inr(t.mrp)}</span></div>
      <div class="sum"><span>Discount</span><span class="num save">− ${inr(t.save)}</span></div>
      <div class="sum"><span>Delivery and collection</span><span class="num${t.delivery ? "" : " save"}">${t.delivery ? inr(t.delivery) : "Free"}</span></div>
      <div class="sum total"><span>To pay</span><span class="num">${inr(t.total)}</span></div>`;
  }
  function renderDrawer() {
    const body = $(".drawer-body"), foot = $(".drawer-foot");
    if (!body) return;
    const lines = cartLines();
    if (!lines.length) {
      body.innerHTML = `<div class="drawer-empty">${icon("shopping-bag")}<h4>Your cart is empty</h4><p>Book a test or add medicines to get started.</p><a class="btn btn-sm" href="lab-tests.html">Browse lab tests</a></div>`;
      foot.hidden = true; return;
    }
    foot.hidden = false;
    body.innerHTML = linesHTML(lines, true);
    const t = totals(lines);
    foot.innerHTML = sumHTML(t) + (t.delivery ? `<p class="muted" style="font-size:13px;margin:-6px 0 12px">Add ${inr((CFG.FREE_DELIVERY_ABOVE || 0) - (t.items - lines.filter(({ p }) => isTest(p)).reduce((a, { p, n }) => a + p.price * n, 0)))} more in medicines or pet care for free delivery.</p>` : "") +
      `<a class="btn btn-block" href="cart.html">Checkout</a>`;
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg, withCart) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.innerHTML = `${icon("circle-check")}<span>${esc(msg)}</span>${withCart ? `<button type="button">View cart</button>` : ""}`;
    const b = el.querySelector("button");
    b && b.addEventListener("click", () => { renderDrawer(); open($(".drawer")); el.classList.remove("is-on"); });
    el.classList.add("is-on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-on"), 2600);
  }
  window.medzToast = toast;

  /* ---------- cards ---------- */
  const TUBE = { lavender: "Lavender tube", gold: "Gold tube", grey: "Grey tube", cup: "Urine cup" };
  const priceHTML = (p) => `<div class="price"><b>${inr(p.price)}</b>${off(p) ? `<span><s>${inr(p.mrp)}</s> <em>${off(p)}% off</em></span>` : ""}</div>`;
  const tubes = (p) => (p.tubes || []).map((tb) => tb === "cup" ? `<span>${icon("flask-round")}${TUBE[tb]}</span>` : `<span><i class="tube tube-${tb}"></i>${TUBE[tb]}</span>`).join("");
  function productCard(p) {
    const href = `product.html?id=${p.id}`;
    return `<article class="pcard"><a href="${href}">
      <div class="pcard-pack">${p.img ? `<img src="${p.img}" alt="${esc(p.name)}, ${esc(p.size)}" loading="lazy" decoding="async" width="600" height="450">` : icon(p.icon || "package")}<span class="size">${esc(p.size)}</span>${p.rx ? `<span class="rx">Rx</span>` : ""}</div>
      <h3>${esc(p.name)}</h3><p class="desc">${esc(p.desc)}</p></a>
      <div class="pcard-foot">${priceHTML(p)}${ctrl(p)}</div></article>`;
  }
  const organImg = (p) => p.organ ? `<img class="organ" src="assets/img/organs/${p.organ}.webp" alt="" width="160" height="160" loading="lazy" decoding="async">` : "";
  function testCard(p) {
    return `<article class="tcard"><a href="test.html?id=${p.id}">
      <div class="tcard-art">${organImg(p)}<span class="organ-pill">${esc(p.organLabel || p.cat)}</span><span class="tag ${p.fasting ? "tag-amber" : "tag-green"}">${p.fasting ? "Fasting needed" : "No fasting"}</span></div>
      <h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      ${p.forShort ? `<ul class="fit"><li class="yes">${icon("check")}<span><b>For:</b> ${esc(p.forShort)}</span></li><li class="no">${icon("x")}<span>${esc(p.notFor)}</span></li></ul>` : ""}
      <div class="tcard-meta"><span>${icon("list-checks")}${p.params} parameter${p.params > 1 ? "s" : ""}</span><span>${icon("clock")}Report ${esc(p.tat.toLowerCase())}</span>${tubes(p)}</div></a>
      <div class="pcard-foot" style="padding:6px 0 0">${priceHTML(p)}${ctrl(p)}</div></article>`;
  }
  function pkgCard(p) {
    return `<article class="pkg${p.featured ? " featured" : ""}">
      ${organImg(p).replace('class="organ"', 'class="organ pkg-art"')}
      ${p.featured ? `<span class="tag pick">Best value</span>` : p.for ? `<span class="tag for">${esc(p.for)}</span>` : ""}
      <h3>${esc(p.name)}</h3><p class="count">${p.tests}+ tests, free home collection</p>
      <ul>${p.includes.map((x) => `<li>${icon("check")}<span>${esc(x)}</span></li>`).join("")}</ul>
      <div class="pcard-foot">${priceHTML(p)}${ctrl(p)}</div></article>`;
  }

  const words = (p) => [p.name, p.short, p.cat, p.desc, p.organLabel || "", (p.aka || []).join(" "), (p.includes || []).join(" ")].join(" ").toLowerCase();
  const CONCERNS = window.MEDZ_CONCERNS || [];
  const concernById = Object.fromEntries(CONCERNS.map((c) => [c.id, c]));

  /* ---------- "what's bothering you?" tiles ---------- */
  $$("[data-concerns]").forEach((el) => {
    el.innerHTML = CONCERNS.map((c) => `<a class="concern" href="lab-tests.html?concern=${c.id}#catalog"><span class="concern-ico"><img src="assets/img/organs/${c.organ}.webp" alt="" width="64" height="64" loading="lazy"></span><span>${esc(c.label)}</span></a>`).join("");
  });

  /* ---------- pincode check ---------- */
  const PINS = CFG.SERVICE_PINS || [];
  const pinOk = (pin) => !PINS.length || PINS.some((x) => pin.startsWith(x));
  $$("[data-pincheck]").forEach((f) => {
    const inp = f.querySelector("input"), out = f.querySelector("[data-pin-out]");
    f.addEventListener("submit", (e) => {
      e.preventDefault(); const pin = inp.value.replace(/\D/g, "");
      out.hidden = false;
      if (!/^\d{6}$/.test(pin)) { out.className = "pin-out bad"; out.textContent = "Enter a 6-digit pincode."; return; }
      if (pinOk(pin)) { out.className = "pin-out good"; out.innerHTML = `${icon("circle-check")} Yes, we collect samples at ${esc(pin)}. Free home collection.`; store.set("medz.pin.v1", pin); }
      else { out.className = "pin-out bad"; out.innerHTML = `${icon("map-pin")} Not yet at ${esc(pin)}. We’re in ${esc(CFG.CITY || "our city")} for now and adding areas soon.`; }
    });
  });

  /* ---------- catalogue grids ---------- */
  $$("[data-grid]").forEach((grid) => {
    const kind = grid.dataset.grid;
    const ids = grid.dataset.ids ? grid.dataset.ids.split(",") : null;
    const limit = +grid.dataset.limit || Infinity;
    const items = ids ? ids.map((id) => byId[id]).filter(Boolean) : catalog.filter((p) => p.kind === kind && (!grid.dataset.popular || p.popular));
    const scope = grid.closest("[data-catalog]") || document;
    const input = grid.dataset.static ? null : $("[data-search]", scope);
    const chips = grid.dataset.static ? [] : $$("[data-filter]", scope);
    const note = grid.dataset.static ? null : $("[data-results]", scope);
    let cat = "All";
    let concern = !grid.dataset.static && kind === "test" ? concernById[new URLSearchParams(location.search).get("concern")] || null : null;
    const q0 = new URLSearchParams(location.search).get("q");
    if (input && q0) input.value = q0;
    const card = kind === "test" ? testCard : kind === "pkg" ? pkgCard : productCard;
    function render() {
      const q = (input ? input.value : "").trim().toLowerCase();
      const pool = concern ? concern.ids.map((id) => byId[id]).filter(Boolean) : cat === "Packages" ? catalog.filter((p) => p.kind === "pkg") : items;
      const list = pool.filter((p) => (concern || cat === "All" || cat === "Packages" || p.cat === cat) && (!q || words(p).includes(q))).slice(0, limit);
      grid.classList.toggle("is-pkgs", cat === "Packages");
      const cchips = grid.dataset.static ? null : $("[data-concern-chips]", scope);
      if (cchips) $$("[data-concern]", cchips).forEach((b) => b.setAttribute("aria-pressed", String(!!concern && b.dataset.concern === concern.id)));
      const cnote = grid.dataset.static ? null : $("[data-concern-note]", scope);
      if (cnote) cnote.hidden = !concern;
      if (concern && title) title.textContent = concern.label;
      grid.innerHTML = list.length ? list.map((p) => (p.kind === "pkg" ? pkgCard(p) : card(p))).join("") :
        `<div class="no-results"><b>No match for “${esc(q)}”${cat !== "All" ? " in " + esc(cat) : ""}.</b><br>Try another name, or <button class="link" data-clear>see everything</button>.</div>`;
      if (note) note.textContent = q ? `${list.length} match${list.length === 1 ? "" : "es"} for “${q}”` : `${list.length} ${cat === "Packages" ? "package" : "test"}${list.length === 1 ? "" : "s"}`;
    }
    const title = $("[data-cat-title]", scope), main = $("[data-cat-main]", scope);
    const cchips = $("[data-concern-chips]", scope);
    if (cchips && !grid.dataset.static) {
      cchips.innerHTML = CONCERNS.map((c) => `<button type="button" class="chip" data-concern="${c.id}" aria-pressed="false">${esc(c.label)}</button>`).join("");
      $$("[data-concern]", cchips).forEach((b) => b.addEventListener("click", () => {
        concern = concern && concern.id === b.dataset.concern ? null : concernById[b.dataset.concern];
        if (!concern && title) title.textContent = (chips.find((x) => x.getAttribute("aria-pressed") === "true") || {}).dataset?.title || "All tests";
        history.replaceState(null, "", concern ? `?concern=${concern.id}#catalog` : location.pathname + "#catalog");
        render(); if (main) main.scrollTo({ top: 0, behavior: "smooth" });
      }));
    }
    chips.forEach((c) => c.addEventListener("click", () => {
      concern = null;
      cat = c.dataset.filter; chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
      if (title) title.textContent = c.dataset.title || cat;
      render();
      if (main && main.scrollHeight > main.clientHeight + 4) main.scrollTo({ top: 0, behavior: "smooth" });
      const shell = main && main.parentElement; if (shell && shell.getBoundingClientRect().top < 0) shell.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    input && input.addEventListener("input", render);
    grid.addEventListener("click", (e) => { if (e.target.closest("[data-clear]")) { input.value = ""; cat = "All"; chips.forEach((x, i) => x.setAttribute("aria-pressed", String(i === 0))); if (title) title.textContent = "All tests"; render(); input.focus(); } });
    render();
  });

  /* ---------- global search ---------- */
  function routeSearch(q, prefer) {
    q = q.trim(); if (!q) return;
    const ql = q.toLowerCase();
    const hit = catalog.find((p) => words(p).includes(ql));
    const kind = prefer || (hit ? hit.kind : "test");
    const page = "lab-tests.html";
    location.href = `${page}?q=${encodeURIComponent(q)}#catalog`;
  }
  $$("form[data-global-search]").forEach((f) => f.addEventListener("submit", (e) => { e.preventDefault(); routeSearch(f.querySelector("input").value, f.dataset.prefer || ""); }));

  /* ---------- detail pages ---------- */
  const params = new URLSearchParams(location.search);
  const detail = $("[data-detail]");
  if (detail) {
    const p = byId[params.get("id")];
    const want = detail.dataset.detail;
    if (!p || (want === "test" ? !isTest(p) || p.kind === "pkg" : isTest(p))) {
      detail.innerHTML = `<div class="done"><h1>We couldn’t find that ${want === "test" ? "test" : "product"}</h1><p>It may have been renamed or removed.</p><a class="btn" style="margin-top:20px" href="${want === "test" ? "lab-tests.html" : "pharma.html"}">See all ${want === "test" ? "tests" : "medicines"}</a></div>`;
    } else if (want === "test") {
      document.title = `${p.name} at home — Medz`;
      const canon = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }));
      canon.href = `${location.origin}/test?id=${encodeURIComponent(p.id)}`;
      const related = catalog.filter((x) => x.kind === "test" && x.id !== p.id && (x.cat === p.cat || x.popular)).slice(0, 3);
      detail.innerHTML = `<div class="detail">
        <div class="detail-main">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="lab-tests.html">Lab tests</a><span>/</span><span aria-current="page">${esc(p.short || p.name)}</span></nav>
          <div class="organ-stage" data-organ="${p.organ || "blood"}" aria-hidden="true">${organImg(p)}<span class="organ-hint">Drag to turn</span></div>
          <span class="tag ${p.fasting ? "tag-amber" : "tag-green"}">${p.fasting ? "Fasting needed" : "No fasting"}</span>
          <h1>${esc(p.name)}</h1>
          ${p.organLabel ? `<p class="organ-line">Checks your <b>${esc(p.organLabel.toLowerCase())}</b></p>` : ""}<p class="lede">${esc(p.about)}</p>
          ${p.aka ? `<p class="aka">Also called: ${p.aka.map(esc).join(", ")}</p>` : ""}
          <div class="facts">
            <div><small>Parameters</small><b>${p.params}</b></div>
            <div><small>Report</small><b>${esc(p.tat)}</b></div>
            <div><small>Sample</small><b>${p.centre ? "At partner centre" : (p.tubes || []).map((tb) => tb === "cup" ? "Urine" : `<i class="tube tube-${tb}"></i> ${TUBE[tb]}`).join(", ")}</b></div>
            <div><small>Collection</small><b>${p.centre ? "Visit centre" : "Free at home"}</b></div>
          </div>
          <div class="prose">
            <h2>Before your test</h2><p>${esc(p.prep)}</p>
            <h2>What it checks</h2><ul class="cols">${p.measures.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
            <div class="fit-boxes"><div class="fit-box yes"><h2>${icon("check")}Who it is for</h2><ul>${p.who.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>
            ${p.notFor ? `<div class="fit-box no"><h2>${icon("x")}What it is not for</h2><p>${esc(p.notFor.replace(/^Not for /, "").replace(/^./, (c) => c.toUpperCase()))}.</p><p class="muted">Not sure which test you need? Ask us on WhatsApp or check with your doctor.</p></div>` : ""}</div>
            <h2>How it works</h2><ul><li>Book a slot and share your address.</li><li>A trained phlebotomist visits with sealed, single-use kits.</li><li>Your sample is processed at an accredited partner lab.</li><li>The report reaches your account and email${p.tat ? `, usually ${p.tat.toLowerCase() === "same day" ? "the same day" : "within " + p.tat.toLowerCase()}` : ""}.</li></ul>
          </div>
          ${p.id === "t-cbc" || p.cat === "Blood" ? `<a class="sample-link" href="sample-report.html">${icon("file-text")}<span><b>See a sample report</b><small>How to read your results, in simple words</small></span></a>` : ""}
          <p class="disclaimer">This information is general and not a diagnosis. Please discuss your results with a doctor.</p>
        </div>
        <div class="buybar">${priceHTML(p)}${ctrl(p)}</div>
        <aside class="buybox">
          ${priceHTML(p)}
          <p class="note">Includes free home sample collection${p.centre ? " (X-ray is done at a partner centre)" : ""}.</p>
          ${ctrl(p)}
          <a class="btn btn-ghost btn-block" href="cart.html">Go to checkout</a>
          <a class="btn btn-ghost btn-block" data-wa="Hi Medz, I have a question about the ${esc(p.name)}." target="_blank" rel="noopener">${icon("message-circle")}Ask on WhatsApp</a>
        </aside>
      </div>
      <section class="section-sm"><h2 class="h2" style="margin-bottom:18px">Often booked together</h2><div class="grid">${related.map(testCard).join("")}</div></section>`;
      if ($("[data-organ]", detail) && !matchMedia("(prefers-reduced-motion: reduce)").matches) import(new URL("assets/js/organ-view.js", document.baseURI).href).catch(() => {});
    } else {
      document.title = `${p.name} — Medz`;
      const related = catalog.filter((x) => x.kind === p.kind && x.id !== p.id && x.cat === p.cat).concat(catalog.filter((x) => x.kind === p.kind && x.id !== p.id && x.img)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
      detail.innerHTML = `<div class="detail">
        <div class="detail-main">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="${p.kind === "pet" ? "petcare.html" : "pharma.html"}">${p.kind === "pet" ? "Pet care" : "Medicines"}</a><span>/</span><span aria-current="page">${esc(p.cat)}</span></nav>
          ${p.rx ? `<span class="tag tag-red">Prescription needed</span>` : `<span class="tag">${esc(p.cat)}</span>`}
          <h1>${esc(p.name)}</h1><p class="lede">${esc(p.about || p.desc)}</p>
          <div class="facts"><div><small>Pack</small><b>${esc(p.size)}</b></div>${p.maker ? `<div><small>Made by</small><b>${esc(p.maker)}</b></div>` : ""}<div><small>Delivery</small><b>Same day before 6 pm</b></div></div>
          ${p.safety ? `<div class="prose"><h2>Before you use it</h2><ul>${p.safety.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>` : ""}
          <p class="disclaimer">Always read the label. ${p.rx ? "A pharmacist checks your prescription before this item is packed. " : ""}This page is general information, not medical advice.</p>
        </div>
        <aside class="buybox">
          <div class="img">${p.img ? `<img src="${p.img}" alt="${esc(p.name)}">` : icon(p.icon || "package")}</div>
          ${priceHTML(p)}${p.mrpChecked ? `<p class="note">MRP inclusive of all taxes.</p>` : ""}
          ${ctrl(p)}
          <a class="btn btn-ghost btn-block" href="cart.html">Go to checkout</a>
        </aside>
      </div>
      ${related.length ? `<section class="section-sm"><h2 class="h2" style="margin-bottom:18px">You may also need</h2><div class="grid">${related.map(productCard).join("")}</div></section>` : ""}`;
    }
    $$("[data-wa]", detail).forEach((a) => { if (CFG.WHATSAPP) a.href = wa(a.dataset.wa); else a.hidden = true; });
  }

  /* ---------- prescription dropzone ---------- */
  function bindDrop(zone) {
    const input = zone.querySelector("input[type=file]"), label = zone.querySelector("[data-drop-label]");
    const accept = (files) => {
      if (!files || !files.length) return;
      const f = files[0];
      if (f.size > 10 * 1024 * 1024) { toast("That file is over 10 MB. Try a photo instead."); return; }
      zone.dataset.file = f.name; label.textContent = f.name;
      zone.classList.add("has-file");
      toast("Prescription attached");
    };
    zone.addEventListener("click", (e) => { if (e.target !== input) input.click(); });
    zone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    input.addEventListener("change", () => accept(input.files));
    ["dragenter", "dragover"].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add("is-over"); }));
    ["dragleave", "drop"].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove("is-over"); }));
    zone.addEventListener("drop", (e) => accept(e.dataTransfer.files));
  }
  $$("[data-drop]").forEach(bindDrop);

  /* ---------- checkout ---------- */
  const co = $("[data-checkout]");
  if (co) {
    const days = [];
    const fmtDay = new Intl.DateTimeFormat("en-IN", { weekday: "short" }), fmtDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
    for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() + i); days.push(d); }
    let day = 0, slot = null, placed = false;
    const slotStart = (txt) => { const m = /(\d+)\s*[–-]\s*(\d+)\s*(am|pm)/i.exec(txt); if (!m) return 0; const end = (+m[2] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0); return end - 2; };
    const past = (txt) => { const now = new Date(); return day === 0 && slotStart(txt) * 60 < now.getHours() * 60 + now.getMinutes() + 60; };
    if ((CFG.SLOTS || []).every((x) => { const now = new Date(); return slotStart(x) * 60 < now.getHours() * 60 + now.getMinutes() + 60; })) day = 1;
    const people = [{ name: "", age: "", sex: "" }];
    const CHANNEL = CFG.API_BASE ? "api" : CFG.WHATSAPP ? "wa" : CFG.SUPPORT_PHONE ? "phone" : "none";
    const keepAddr = () => { const g = (id) => { const el = $("#" + id); return el ? el.value : ""; }; if ($("#coName")) store.set(ADDR_KEY, { name: g("coName"), phone: g("coPhone"), line: g("coLine"), area: g("coArea"), pin: g("coPin") }); };
    const draw = () => {
      if (placed) return;
      const lines = cartLines();
      if (!lines.length) {
        co.innerHTML = `<div class="done"><div class="ok" style="background:var(--soft-2);color:var(--lilac-dark)">${icon("shopping-bag")}</div><h1>Your cart is empty</h1><p>Pick a test or a health checkup, then come back here.</p><div style="display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap"><a class="btn" href="lab-tests.html">Book a lab test</a><a class="btn btn-ghost" href="lab-tests.html#packages">Health checkups</a></div></div>`;
        return;
      }
      const hasTest = lines.some(({ p }) => isTest(p)), hasGoods = lines.some(({ p }) => !isTest(p)), hasRx = lines.some(({ p }) => p.rx);
      const fasting = lines.some(({ p }) => isTest(p) && p.fasting);
      const a = store.get(ADDR_KEY, {});
      if (!a.pin && store.get("medz.pin.v1", "")) a.pin = store.get("medz.pin.v1", "");
      if (!people[0].name && a.name) people[0].name = a.name;
      const n = hasTest ? people.length : 1;
      const t = totals(lines.map(({ p, n: q }) => ({ p, n: isTest(p) ? q * n : q })));
      const online = !!CFG.RAZORPAY_KEY;
      const step = (() => { let k = 0; return () => ++k; })();
      co.innerHTML = `${CHANNEL === "none" ? `<div class="notice">${icon("clock")}<div><b>Online booking opens soon in ${esc(CFG.CITY || "your city")}.</b><p>You can look around and plan your tests. We can’t take an order on the website yet.</p></div></div>` : ""}<div class="checkout">
        <form id="coForm" novalidate>
          ${hasTest ? `<div class="co-step"><h2><span class="n">${step()}</span>Who is the test for?</h2>
            <p class="muted" style="margin:-4px 0 14px">Age and gender help the lab use the right normal ranges. Add family members to book for them too.</p>
            ${people.map((pp, i) => `<div class="person" data-person="${i}">
              <div class="person-head"><b>${i === 0 ? "Person 1" : "Person " + (i + 1)}</b>${i ? `<button type="button" class="link" data-rm="${i}">Remove</button>` : ""}</div>
              <div class="form-grid three">
                <div class="field"><label for="pn${i}">Name</label><input id="pn${i}" data-pf="name" value="${esc(pp.name)}" autocomplete="${i ? "off" : "name"}"><span class="err">Enter a name</span></div>
                <div class="field"><label for="pa${i}">Age</label><input id="pa${i}" data-pf="age" inputmode="numeric" maxlength="3" value="${esc(pp.age)}"><span class="err">Enter age</span></div>
                <div class="field"><label for="ps${i}">Gender</label><select id="ps${i}" data-pf="sex"><option value="">Select</option>${["Female", "Male", "Other"].map((g) => `<option${pp.sex === g ? " selected" : ""}>${g}</option>`).join("")}</select><span class="err">Select gender</span></div>
              </div></div>`).join("")}
            ${people.length < 5 ? `<button type="button" class="btn btn-ghost btn-sm" data-add-person>${icon("plus")} Add family member</button>` : ""}
            ${people.length > 1 ? `<p class="muted" style="margin-top:10px">All tests in your cart are booked for each person. One visit, same slot.</p>` : ""}
          </div>` : ""}
          <div class="co-step"><h2><span class="n">${step()}</span>Contact and address</h2>
            <div class="form-grid">
              <div class="field"><label for="coName">Full name</label><input id="coName" autocomplete="name" required value="${esc(a.name || (user && user.name) || "")}"><span class="err">Enter your name</span></div>
              <div class="field"><label for="coPhone">Mobile number</label><input id="coPhone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit number" required value="${esc(a.phone || "")}"><span class="err">Enter a 10-digit mobile number</span></div>
              <div class="field full"><label for="coLine">House, building, street</label><input id="coLine" autocomplete="address-line1" required value="${esc(a.line || "")}"><span class="err">Enter your address</span></div>
              <div class="field"><label for="coArea">Area or landmark</label><input id="coArea" autocomplete="address-line2" value="${esc(a.area || "")}"></div>
              <div class="field"><label for="coPin">Pincode</label><input id="coPin" inputmode="numeric" autocomplete="postal-code" maxlength="6" required value="${esc(a.pin || "")}"><span class="err" data-pin-err>Enter a 6-digit pincode</span></div>
            </div>
          </div>
          ${hasTest ? `<div class="co-step"><h2><span class="n">${step()}</span>Sample collection slot</h2>
            ${fasting ? `<p class="tag tag-amber" style="margin-bottom:14px">${icon("clock")} One of your tests needs fasting. Pick a morning slot.</p>` : ""}
            <div class="days" role="group" aria-label="Day">${days.map((d, i) => `<button type="button" class="day" data-day="${i}" aria-pressed="${i === day}"><small>${i === 0 ? "Today" : i === 1 ? "Tomorrow" : fmtDay.format(d)}</small><b>${d.getDate()}</b></button>`).join("")}</div>
            <div class="slots" role="group" aria-label="Time">${(CFG.SLOTS || []).map((s) => `<button type="button" class="slot" data-slot="${esc(s)}" aria-pressed="${s === slot}"${past(s) ? " disabled" : ""}>${esc(s)}</button>`).join("")}</div>
            <p class="err" id="slotErr" style="color:var(--red);font-size:13px;margin-top:8px" hidden>Pick a time slot</p>
          </div>` : ""}
          ${hasRx ? `<div class="co-step"><h2><span class="n">${step()}</span>Prescription</h2>
            <label class="pay-opt drop" data-drop tabindex="0">${icon("upload")}<span><b data-drop-label>Upload your prescription</b><small>Photo or PDF, up to 10 MB. A pharmacist checks it before packing.</small></span><input type="file" accept="image/*,.pdf"></label>
            <p class="err" id="rxErr" style="color:var(--red);font-size:13px" hidden>Add your prescription to continue</p>
          </div>` : ""}
          <div class="co-step"><h2><span class="n">${step()}</span>Payment</h2>
            ${online ? `<label class="pay-opt"><input type="radio" name="pay" value="online" checked><span><b>Pay online</b><small>UPI, cards, netbanking via Razorpay</small></span></label>` : ""}
            <label class="pay-opt"><input type="radio" name="pay" value="cod" ${online ? "" : "checked"}><span><b>Pay ${hasTest && !hasGoods ? "at collection" : "on delivery"}</b><small>Cash or UPI to our team${hasTest && hasGoods ? " at collection or delivery" : ""}</small></span></label>
          </div>
        </form>
        <aside class="summary">
          <h2>Order summary</h2>
          ${linesHTML(lines, false)}
          ${hasTest && n > 1 ? `<p class="sum" style="margin-top:8px"><span>Tests booked for</span><span>${n} people</span></p>` : ""}
          <div style="margin-top:12px">${sumHTML(t)}</div>
          <button class="btn btn-block" type="submit" form="coForm" id="placeBtn"${CHANNEL === "none" ? " disabled" : ""}>${CHANNEL === "none" ? "Booking opens soon" : online ? "Continue to pay " + inr(t.total) : CHANNEL === "wa" ? "Book on WhatsApp" : "Place order"}</button>
          ${CHANNEL === "wa" ? `<p class="muted" style="font-size:12px;margin-top:10px">WhatsApp opens with your booking details. Tap send to confirm it with our team.</p>` : ""}
          <p class="muted" style="font-size:12px;margin-top:10px">By placing the order you agree to our <a class="link" href="terms.html">terms</a> and <a class="link" href="refund.html">refund policy</a>.</p>
        </aside></div>`;
      $$("[data-drop]", co).forEach((z) => { bindDrop(z); z.querySelector("input").addEventListener("change", () => { const e = $("#rxErr"); if (e) e.hidden = true; }); });
      $$(".field input, .field select", co).forEach((inp) => inp.addEventListener(inp.tagName === "SELECT" ? "change" : "input", () => { inp.closest(".field").classList.remove("has-error"); keepAddr(); }));
      $$("[data-person]", co).forEach((row) => $$("[data-pf]", row).forEach((inp) => inp.addEventListener(inp.tagName === "SELECT" ? "change" : "input", () => { people[+row.dataset.person][inp.dataset.pf] = inp.value; })));
      const add = $("[data-add-person]", co); if (add) add.addEventListener("click", () => { keepAddr(); people.push({ name: "", age: "", sex: "" }); draw(); const last = $("#pn" + (people.length - 1)); last && last.focus(); });
      $$("[data-rm]", co).forEach((b) => b.addEventListener("click", () => { keepAddr(); people.splice(+b.dataset.rm, 1); draw(); }));
      $$("[data-day]", co).forEach((b) => b.addEventListener("click", () => { keepAddr(); day = +b.dataset.day; if (slot && past(slot)) slot = null; draw(); }));
      $$("[data-slot]", co).forEach((b) => b.addEventListener("click", () => { slot = b.dataset.slot; $$("[data-slot]", co).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); const e = $("#slotErr"); if (e) e.hidden = true; }));
      $("#coForm").addEventListener("submit", (e) => { e.preventDefault(); place({ lines, t, hasTest, hasRx }); });
    };
    function check(id, ok) { const f = $("#" + id).closest(".field"); f.classList.toggle("has-error", !ok); return ok; }
    async function place({ lines, t, hasTest, hasRx }) {
      const v = (id) => $("#" + id).value.trim();
      let ok = true;
      ok = check("coName", v("coName").length > 1) && ok;
      ok = check("coPhone", /^[6-9]\d{9}$/.test(v("coPhone").replace(/\D/g, "").slice(-10))) && ok;
      ok = check("coLine", v("coLine").length > 3) && ok;
      const pinErr = $("[data-pin-err]", co), pin = v("coPin");
      if (pinErr) pinErr.textContent = /^\d{6}$/.test(pin) ? `We don’t collect at ${pin} yet. We’re in ${CFG.CITY || "our city"} for now.` : "Enter a 6-digit pincode";
      ok = check("coPin", /^\d{6}$/.test(pin) && pinOk(pin)) && ok;
      if (hasTest) people.forEach((pp, i) => {
        ok = check("pn" + i, pp.name.trim().length > 1) && ok;
        ok = check("pa" + i, /^\d{1,3}$/.test(pp.age) && +pp.age > 0 && +pp.age < 120) && ok;
        ok = check("ps" + i, !!pp.sex) && ok;
      });
      if (hasTest && !slot) { $("#slotErr").hidden = false; ok = false; }
      const rxZone = $("[data-drop]", co);
      if (hasRx && !(rxZone && rxZone.dataset.file)) { $("#rxErr").hidden = false; ok = false; }
      if (CHANNEL === "none") return;
      if (!ok) { const first = $(".has-error input, .has-error select", co) || $("#slotErr:not([hidden])") || $("#rxErr:not([hidden])"); first && first.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const addr = { name: v("coName"), phone: v("coPhone").replace(/\D/g, "").slice(-10), line: v("coLine"), area: v("coArea"), pin: v("coPin") };
      store.set(ADDR_KEY, addr);
      const pay = (co.querySelector("input[name=pay]:checked") || {}).value || "cod";
      const order = {
        ref: "MZ" + Date.now().toString(36).toUpperCase().slice(-6),
        at: new Date().toISOString(),
        items: lines.map(({ p, n }) => ({ id: p.id, name: p.name, qty: n, price: p.price })),
        totals: t, address: addr, pay, people: hasTest ? people.map((pp) => ({ ...pp })) : [],
        slot: hasTest ? { day: days[day].toDateString(), time: slot } : null,
        status: "Requested",
      };
      const btn = $("#placeBtn"); btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Placing order`;
      try {
        if (CFG.API_BASE) {
          const res = await fetch(CFG.API_BASE + "/orders", { method: "POST", headers: { "Content-Type": "application/json", ...(localStorage.getItem("token") ? { Authorization: "Bearer " + localStorage.getItem("token") } : {}) }, body: JSON.stringify(order) });
          if (!res.ok) throw new Error("Order failed");
          const data = await res.json();
          order.ref = data.ref || order.ref; order.status = data.status || "Confirmed";
          if (pay === "online" && CFG.RAZORPAY_KEY && data.razorpayOrderId) {
            await payOnline(order, data.razorpayOrderId);
            order.status = "Paid";
          }
        }
        let waUrl = "";
        if (CHANNEL === "wa") {
          const fmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
          const msg = [`Hi Medz, I'd like to book a home sample collection.`, `Booking ${order.ref}`,
            `Tests: ${order.items.map((i) => i.name + (i.qty > 1 ? " x" + i.qty : "")).join(", ")}`,
            order.people.length ? `For: ${order.people.map((pp) => `${pp.name} (${pp.age}, ${pp.sex})`).join("; ")}` : "",
            order.slot ? `Slot: ${fmt.format(new Date(order.slot.day))}, ${order.slot.time}` : "",
            `Address: ${[addr.line, addr.area, addr.pin].filter(Boolean).join(", ")}`, `Phone: ${addr.phone}`, `Total: ${inr(t.total)} (pay at collection)`].filter(Boolean).join("\n");
          waUrl = `https://wa.me/${CFG.WHATSAPP}?text=${encodeURIComponent(msg)}`;
          window.open(waUrl, "_blank", "noopener");
        }
        const all = store.get(ORDERS_KEY, []); all.unshift(order); store.set(ORDERS_KEY, all);
        placed = true;
        window.medzCart.clear();
        co.innerHTML = `<div class="done"><div class="ok">${icon("check")}</div>
          <h1>${CHANNEL === "api" ? "Order placed" : CHANNEL === "wa" ? "Almost done: send it on WhatsApp" : "Almost done: call us to confirm"}</h1>
          <p>${CHANNEL === "api" ? "We’ve sent the details to your phone." : CHANNEL === "wa" ? "We opened WhatsApp with your booking. Tap send so our team gets it and confirms your slot." : "Call us on " + esc(CFG.SUPPORT_PHONE) + " and share your order ID. We confirm your slot on the call."}${order.slot ? " Sample collection: " + esc(new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short" }).format(new Date(order.slot.day))) + ", " + esc(order.slot.time) + "." : ""}</p>
          <span class="ref">Order ID ${esc(order.ref)}</span>
          ${CHANNEL === "wa" ? `<p><a class="btn" href="${esc(waUrl)}" target="_blank" rel="noopener">${icon("message-circle")} Open WhatsApp again</a></p>` : CHANNEL === "phone" ? `<p><a class="btn" href="tel:${esc(CFG.SUPPORT_PHONE.replace(/\s/g, ""))}">${icon("phone")} Call ${esc(CFG.SUPPORT_PHONE)}</a></p>` : ""}
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn" href="profile.html#orders">View my orders</a><a class="btn btn-ghost" href="index.html">Back to home</a></div></div>`;
        scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        btn.disabled = false; btn.textContent = "Try again";
        toast("The order didn’t go through. Check your connection and try again.");
      }
    }
    function payOnline(order, rzpOrderId) {
      return new Promise((resolve, reject) => {
        const go = () => new window.Razorpay({
          key: CFG.RAZORPAY_KEY, order_id: rzpOrderId, name: "Medz", description: "Order " + order.ref,
          prefill: { name: order.address.name, contact: order.address.phone }, theme: { color: "#7b5cf5" },
          handler: resolve, modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
        }).open();
        if (window.Razorpay) return go();
        const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = go; s.onerror = reject; document.head.appendChild(s);
      });
    }
    window.addEventListener("medz:cart", draw);
    draw();
  }

  /* ---------- orders (account page) ---------- */
  const ordersEl = $("[data-orders]");
  if (ordersEl) {
    const all = store.get(ORDERS_KEY, []);
    const n = $("#totalOrders"), s = $("#totalSpent");
    if (n) n.textContent = all.length;
    if (s) s.textContent = inr(all.reduce((a, o) => a + (o.totals ? o.totals.total : 0), 0));
    if (all.length) ordersEl.innerHTML = all.map((o) => `<div class="order">
      <div class="order-top"><b>${esc(o.ref)}</b><span class="tag ${o.status === "Requested" ? "tag-amber" : "tag-green"}">${esc(o.status)}</span></div>
      <p>${esc(new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(o.at)))}</p>
      <p>${o.items.map((i) => esc(i.name) + (i.qty > 1 ? " × " + i.qty : "")).join(", ")}</p>
      ${o.slot ? `<p>Collection: ${esc(new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(o.slot.day)))}, ${esc(o.slot.time)}</p>` : ""}
      <p class="num"><b style="color:var(--ink)">${inr(o.totals.total)}</b> ${o.pay === "online" ? "paid online" : "to pay on " + (o.slot ? "collection" : "delivery")}</p></div>`).join("");
  }

  function syncAll() {
    syncHeader(); syncControls();
    if (openSheet && openSheet.classList.contains("drawer")) renderDrawer();
    window.dispatchEvent(new Event("medz:cart"));
  }
  syncHeader(); syncControls();
  window.addEventListener("storage", (e) => { if (e.key === CART_KEY) { cart = store.get(CART_KEY, {}); syncAll(); } });
})();
