/* Medz motion: small and native. No libraries.
   - gentle reveal of sections and cards as they enter the screen
   - the lab "story": a sticky full-screen section whose 3D follows scroll
   - fly-to-cart feedback
   Scrolling stays native; everything is skipped under prefers-reduced-motion. */
(function () {
  "use strict";
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const ctl = (window.medzScene = window.medzScene || { p: 0 });

  /* ---------- reveal ---------- */
  if (!REDUCE && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    const watch = (el, delay) => { if (el.classList.contains("reveal")) return; el.classList.add("reveal"); if (delay) el.style.transitionDelay = delay + "ms"; io.observe(el); };
    $$("[data-reveal]").forEach((el) => watch(el, 0));
    $$("[data-reveal-kids]").forEach((wrap) => {
      const run = () => Array.from(wrap.children).forEach((k, i) => watch(k, Math.min(i, 6) * 60));
      run(); new MutationObserver(run).observe(wrap, { childList: true });
    });
  }

  /* ---------- lab story ---------- */
  const story = $("[data-story-section]");
  if (story) {
    const fd = parseFloat(story.dataset.fade) || 0.04;
    const caps = $$("[data-show]", story).map((el) => { const [a, b] = el.dataset.show.split(",").map(Number); return { el, a, b }; });
    const bar = $(".story-bar i", story);
    let ticking = false;
    const frame = () => {
      ticking = false;
      const r = story.getBoundingClientRect();
      const travel = Math.max(1, story.offsetHeight - innerHeight);
      const p = clamp(-r.top / travel);
      ctl.p = p;
      story.style.setProperty("--p", p.toFixed(4));
      const heroEnd = parseFloat(story.dataset.hero) || 0.085;
      story.classList.toggle("past-hero", p > heroEnd);
      if (bar) bar.style.transform = `scaleX(${p})`;
      for (const c of caps) {
        const o = REDUCE ? (c === caps[0] ? 1 : 0) : smooth(c.a - fd, c.a + fd, p) * (1 - smooth(c.b - fd, c.b + fd, p));
        c.el.style.opacity = o.toFixed(3);
        c.el.style.transform = `translate3d(0, ${((1 - o) * 20).toFixed(1)}px, 0)`;
      }
      const inside = r.top <= 0 && r.bottom >= innerHeight;
      document.body.classList.toggle("story-on", !REDUCE && inside && (!story.hasAttribute("data-hero") || (p > heroEnd + 0.004 && p < 0.995)));
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    frame();
  }

  /* ---------- fly to cart ---------- */
  if (!REDUCE) document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    const cart = $$("[data-open-cart]").find((c) => c.offsetParent && c.getBoundingClientRect().width);
    if (!cart || !cart.animate) return;
    const a = btn.getBoundingClientRect(), b = cart.getBoundingClientRect();
    const pill = document.createElement("div");
    pill.className = "fly";
    pill.style.left = a.left + a.width / 2 - 13 + "px";
    pill.style.top = a.top + a.height / 2 - 6 + "px";
    document.body.appendChild(pill);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const lift = Math.min(-60, dy - 80);
    pill.animate([
      { transform: "translate(0,0) rotate(0) scale(1)" },
      { transform: `translate(${dx * 0.5}px, ${lift}px) rotate(270deg) scale(1.1)`, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) rotate(540deg) scale(.45)` },
    ], { duration: 700, easing: "cubic-bezier(.45,0,.3,1)" }).onfinish = () => {
      pill.remove();
      cart.animate([{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
    };
  }, true);
})();
