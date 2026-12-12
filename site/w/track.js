/* Sublime MediSpa · first-party analytics + consent banner (spec D3).
   Local mode: events are kept in this browser (localStorage "sublime.events") so /admin can show them.
   Live site: the same events are batched to /api/e (Netlify function → Supabase) with sendBeacon.
   Never records form contents, names, emails or phone numbers. */
(function () {
  const KEY = "sublime.events", CK = "sublime.consent", MAX = 4000;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (window.SUBLIME_TRACK === false) { window.track = () => {}; window.SublimePrivacy = () => {}; return } // kill switch
  const Q = []; let qt = null;
  const flush = () => { clearTimeout(qt); qt = null; if (!Q.length) return; const body = JSON.stringify({ e: Q.splice(0, 50) });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon("/api/e", new Blob([body], { type: "application/json" })))) fetch("/api/e", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }) } catch {}
    if (Q.length) flush() };
  if (!LOCAL) { document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush() }); addEventListener("pagehide", flush) }
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const consent = () => get(CK, null);

  /* ---------- consent banner ---------- */
  function banner() {
    if (consent() || /\/admin\//.test(location.pathname)) return;
    const b = document.createElement("div");
    b.className = "consent"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Privacy choices");
    b.innerHTML = `<p><span class="c-long">We use our own anonymous analytics to improve this site. No ads, no selling data, and never anything you type.</span><span class="c-short">Anonymous analytics only, never ads.</span> <a class="ul" href="privacy.html">Privacy</a></p>
      <div><button class="pill-x" data-c="essential">Essential only</button><button class="pill" data-c="all">Allow</button></div>`;
    b.addEventListener("click", e => { const c = e.target.closest("[data-c]"); if (!c) return; set(CK, { v: c.dataset.c, at: Date.now() }); b.classList.add("bye"); setTimeout(() => b.remove(), 400); if (c.dataset.c === "all") ev("consent_given") });
    document.body.appendChild(b);
  }
  // don't cover the first screen: show once they start scrolling, or after 6 seconds
  function bannerLater() {
    if (consent() || /\/admin\//.test(location.pathname)) return;
    let shown = false; const go = () => { if (shown) return; shown = true; removeEventListener("scroll", onS); banner() };
    const onS = () => { if (scrollY > innerHeight * .35) go() };
    addEventListener("scroll", onS, { passive: true }); setTimeout(go, 6000);
  }
  window.SublimePrivacy = () => { try { localStorage.removeItem(CK) } catch {} banner() };

  /* ---------- identity: anonymous visitor + 30-minute session, only with consent ---------- */
  function ids() {
    const c = consent(); if (!c || c.v !== "all") return { vid: null, sid: null };
    let vid = get("sublime.vid", null); if (!vid) { vid = rid(); set("sublime.vid", vid) }
    let s = get("sublime.sid", null); const now = Date.now();
    if (!s || now - s.last > 30 * 60e3) s = { id: rid(), last: now, n: 0 };
    s.last = now; set("sublime.sid", s);
    return { vid, sid: s.id };
  }
  const device = () => /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "phone" : /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : "laptop";
  const refDomain = () => { try { const h = new URL(document.referrer).hostname; return h === location.hostname ? "" : h } catch { return "" } };
  const utm = new URLSearchParams(location.search);
  const page = () => location.pathname.split("/").pop() + (new URLSearchParams(location.search).get("p") ? "?p=" + new URLSearchParams(location.search).get("p") : "");

  function ev(type, props = {}) {
    const c = consent();
    if (!c && type !== "pageview") return;              // nothing but an anonymous count before a choice
    if (c && c.v === "essential" && type !== "pageview") return;
    const { vid, sid } = ids();
    const e = { ts: Date.now(), type, path: page(), vid, sid, device: device() };
    if (type === "pageview") { e.ref = refDomain(); for (const k of ["utm_source", "utm_medium", "utm_campaign"]) if (utm.get(k)) e[k] = utm.get(k) }
    if (Object.keys(props).length) e.props = props;
    if (LOCAL) { const all = get(KEY, []); all.push(e); if (all.length > MAX) all.splice(0, all.length - MAX); set(KEY, all); return }
    Q.push(e); if (Q.length >= 20) flush(); else if (!qt) qt = setTimeout(flush, 10000);
  }
  window.track = ev;

  /* ---------- what gets recorded ---------- */
  addEventListener("DOMContentLoaded", () => {
    if (/\/admin\//.test(location.pathname)) return;
    bannerLater(); ev("pageview"); const pc = document.getElementById("privChoices"); if (pc) pc.hidden = false;
    const q = new URLSearchParams(location.search);
    if (/treatment\.html$/.test(location.pathname) && q.get("p")) ev("treatment_view", { t: q.get("p") });
    // scroll depth
    const hit = new Set();
    addEventListener("scroll", () => { const d = (scrollY + innerHeight) / document.documentElement.scrollHeight;
      for (const m of [25, 50, 75, 100]) if (d * 100 >= m - 2 && !hit.has(m)) { hit.add(m); ev("scroll", { d: m }) } }, { passive: true });
    // sections seen
    const io = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target);
      ev(x.target.id === "pricing" ? "pricing_view" : "vagaro_widget_view", x.target.id === "pricing" ? { t: q.get("p") } : {}) }), { threshold: .3 });
    setTimeout(() => ["pricing", "vgWidget"].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el) }), 600);
  });
  document.addEventListener("click", e => {
    const a = e.target.closest("a,button"); if (!a) return;
    const h = a.getAttribute("href") || "";
    if (a.closest("#slides")) ev("slide_click", { to: h });
    const cc = a.closest(".cc"); if (cc) ev("concern_open", { c: (cc.querySelector(".nm") || cc).textContent.replace(/^\d+/, "").trim().slice(0, 40) });
    if (/book\.html|vagaro\.com/.test(h) || a.hasAttribute("data-vg") || a.id === "vg") ev("book_click", { from: page(), label: a.textContent.trim().slice(0, 40) });
    else if (/^tel:/.test(h)) ev("call_click");
    else if (/^mailto:/.test(h)) ev("email_click");
    else if (/promotions\.html/.test(h)) ev("promo_click");
    if (a.dataset.add) ev("add_to_bag", { p: a.dataset.add });
    if (a.id === "checkout") ev("checkout_start");
  }, true);
  document.addEventListener("submit", e => { const f = e.target; ev("form_sent", { form: f.getAttribute("name") || f.id || "form" }) }, true);
})();
