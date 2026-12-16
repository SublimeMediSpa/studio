/* Sublime MediSpa · content Cherine edits in /admin.
   Uses the defaults (site-defaults.js) unless a published version exists.
   Live site: live-content.js (proxied from Supabase Storage, rewritten on every Publish, cached 60 s) sets window.SITE_LIVE.
   If it can't load, the site falls back to the defaults baked in at build time, so it never breaks.
   Local mode (localhost, no Supabase): the published version lives in this browser (localStorage). */
(function () {
  const D = window.SITE_DEFAULTS || {};
  let pub = window.SITE_LIVE && window.SITE_LIVE.content ? window.SITE_LIVE : null;
  if (!pub && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { try { pub = JSON.parse(localStorage.getItem("sublime.published") || "null") } catch {} }
  if (/[?&]preview=draft\b/.test(location.search)) { try { const d = JSON.parse(localStorage.getItem("sublime.draft") || "null"); if (d) pub = { version: "draft", content: d } } catch {} } // /admin preview
  const C = pub && pub.content ? pub.content : D;
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, her local date
  const live = x => !x.hidden && (!x.start || x.start <= today) && (!x.end || x.end >= today);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rich = s => esc(s).replace(/\*(.+?)\*/g, "<i>$1</i>"); // *word* = light italic emphasis
  window.SITE = {
    version: pub ? pub.version : 0,
    slides: (C.slides || D.slides || []).filter(live),
    promotions: (C.promotions || D.promotions || []).filter(live),
    promoPage: { ...D.promoPage, ...(C.promoPage || {}) },
    prices: { ...D.prices, ...(C.prices || {}) },
    priceAdds: { ...(D.priceAdds || {}), ...(C.priceAdds || {}) },
    images: { ...D.images, ...(C.images || {}) },
    tx: { ...(D.tx || {}), ...(C.tx || {}) }, // sections added to treatment pages in Studio (Treatment pages)
    recs: { ...(D.recs || {}), ...(C.recs || {}) }, // products recommended at the bottom of each treatment page (Studio · Treatment pages)
    offers: (() => { const d = D.offers || {}, c = C.offers || {}; const L = k => (c[k] || d[k] || []).filter(x => !x.hidden); return { packages: L("packages"), memberships: L("memberships"), gifts: L("gifts") } })(), // Studio · Offers
    newTx: (C.newTx || []).filter(x => x && x.slug && !x.hidden), // treatments she added in Studio (each has its own Shopify page)
    menu: C.menu || {}, // Studio · Treatment pages: order and hidden treatments in the menu
    texts: C.texts || {}, // wording she changed in Studio · Edit on page, by textKey()
    live, esc, rich
  };
})();
