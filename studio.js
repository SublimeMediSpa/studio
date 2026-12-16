/* Sublime Studio, Shopify admin app. Built by tools/build_theme.py from the static site's admin/admin.js + tools/studio-app/ */
/* Sublime Studio · the app Cherine opens in Shopify admin (Apps > Studio) to edit the website.
   Publish saves into the shop's own data (metafields sublime_studio.content / draft / history); the theme reads them.
   Uploaded photos go to Shopify Files. No server and no key: Shopify's App Bridge signs each request. */
(function () {
const D = window.SITE_DEFAULTS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rich = s => esc(s).replace(/\*(.+?)\*/g, "<i>$1</i>");
const clone = o => JSON.parse(JSON.stringify(o));
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch (e) { toast("This browser's storage is full. Remove some uploaded images (local mode only).", 5000); return false } } };
const src = p => { if (!p) return ""; if (typeof K !== "undefined" && K.local[p]) return K.local[p]; if (/^(data:|https?:)/.test(p)) return p; const m = /^(?:\.\.)?\/?assets\/(.+)$/.exec(p); return m ? (window.SA || "/") + m[1].replace(/\//g, "--") : p }; // theme photos sit flat in its assets folder
const today = () => new Date().toLocaleDateString("en-CA");
const fmtDate = d => d ? new Date(d + "T12:00").toLocaleDateString("en-CA", { month: "short", day: "numeric" }) : "";
const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : new Date(t).toLocaleDateString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) };

/* ---------- backend: Shopify. Studio is an app inside Shopify admin and saves into the shop's own data ----------
   Content, draft and history are shop metafields (namespace sublime_studio, type json); the theme reads them.
   Photos go to Shopify Files. Requests use App Bridge's Direct API access, so there is no server and no key. */
const SP = Object.assign({ api: "shopify:admin/api/2026-10/graphql.json", ns: "sublime_studio", store: "https://shop.sublimemedispa.com", assets: "", name: "Cherine" }, window.SUBLIME_SHOPIFY || {});
const LIVE = true, sb = null;
const K = { user: null, shop: null, pub: null, draft: null, hist: [], media: [], local: {} }; // cache, so screens stay instant
const MEDIA_ALT = "Studio · "; // photos Cherine uploads carry this in their alt text, so Studio lists only hers
async function gql(query, variables = {}) {
  let r;
  try { r = await fetch(SP.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) }) }
  catch { throw new Error("Can't reach Shopify. Check the internet connection and try again.") }
  if (r.status === 401 || r.status === 403) throw new Error("Shopify didn't allow this. Ask Ali to check the Studio app's permissions.");
  let j; try { j = await r.json() } catch { throw new Error("Shopify sent an unexpected answer (" + r.status + ").") }
  if (j.errors && j.errors.length) throw new Error(j.errors.map(e => e.message).join("; "));
  return j.data;
}
const ue = x => { if (x && x.userErrors && x.userErrors.length) throw new Error(x.userErrors.map(e => e.message).join("; ")); return x };
const jparse = v => { try { return v ? JSON.parse(v) : null } catch { return null } };
const parseLive = t => { const m = /window\.SITE_LIVE\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(t || ""); try { return m ? JSON.parse(m[1]) : null } catch { return null } };
async function setMeta(fields) { // [{ key, value }]: value null deletes the metafield
  const set = fields.filter(f => f.value != null), del = fields.filter(f => f.value == null);
  if (set.length) ue((await gql(`mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { field message } } }`,
    { m: set.map(f => ({ ownerId: K.shop, namespace: SP.ns, key: f.key, type: "json", value: JSON.stringify(f.value) })) })).metafieldsSet);
  if (del.length) ue((await gql(`mutation($m: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $m) { userErrors { field message } } }`,
    { m: del.map(f => ({ ownerId: K.shop, namespace: SP.ns, key: f.key })) })).metafieldsDelete);
}
const toMedia = f => ({ id: f.id, name: (f.alt || "").slice(MEDIA_ALT.length) || "photo", src: f.image.url, at: Date.parse(f.createdAt) || 0 });
async function loadAll() {
  const d = await gql(`{
    shop { id name
      content: metafield(namespace: "${SP.ns}", key: "content") { value }
      draft: metafield(namespace: "${SP.ns}", key: "draft") { value }
      history: metafield(namespace: "${SP.ns}", key: "history") { value } }
    themes(first: 1, roles: [MAIN]) { nodes { files(filenames: ["assets/stock--light.jpg", "assets/live-content.js"]) { nodes { filename body {
      ... on OnlineStoreThemeFileBodyUrl { url } ... on OnlineStoreThemeFileBodyText { content } } } } } }
    files(first: 250, sortKey: CREATED_AT, reverse: true, query: "media_type:IMAGE") { pageInfo { hasNextPage endCursor } nodes { id alt createdAt fileStatus ... on MediaImage { image { url } } } }
  }`);
  K.shop = d.shop.id;
  const tf = ((((d.themes || {}).nodes || [])[0] || {}).files || {}).nodes || [], by = n => (tf.find(f => f.filename === n) || {}).body || {};
  // the live theme's photos, for thumbnails. Shopify's file URL is short-lived and signed, so only its theme number is used: /cdn/shop/t/<n>/assets/
  const ph = by("assets/stock--light.jpg").url || "", tn = /\/t\/(\d+)\/assets\//.exec(ph);
  window.SA = tn ? SP.store + "/cdn/shop/t/" + tn[1] + "/assets/" : SP.assets || window.SA; // the live theme's photos, for thumbnails (a photo, because Shopify returns text files as text, not a URL)
  const pub = jparse(d.shop.content && d.shop.content.value) || parseLive(by("assets/live-content.js").content); // first run: start from the theme's last publish
  const older = jparse(d.shop.history && d.shop.history.value) || [], seen = new Set();
  K.hist = [pub, ...older].filter(h => h && h.content && !seen.has(h.version) && seen.add(h.version))
    .map(h => ({ version: h.version, at: h.at, by: h.by || "", summary: h.summary || [], content: h.content }));
  const known = new Set((D.treatments || []).map(t => t.slug)), tidy = c => { for (const k of Object.keys((c && c.images) || {})) if (k.startsWith("tx:") && !known.has(k.slice(3))) delete c.images[k]; return c }; // treatments taken off the site leave Studio's lists too
  K.hist.forEach(h => tidy(h.content));
  K.pub = K.hist[0] || null;
  K.draft = jparse(d.shop.draft && d.shop.draft.value) || LS.get("sublime.draft", null); // drafts follow her between laptops
  if (K.draft) tidy(K.draft);
  K.media = ((d.files || {}).nodes || []).filter(f => (f.alt || "").startsWith(MEDIA_ALT) && f.image && f.image.url).map(toMedia);
  if (d.files && d.files.pageInfo && d.files.pageInfo.hasNextPage) moreMedia(d.files.pageInfo.endCursor); // the rest of her uploads (hundreds, with the year folders) load in the background
}
async function moreMedia(after) {
  try {
    while (after) {
      const f = (await gql(`query($a: String) { files(first: 250, after: $a, sortKey: CREATED_AT, reverse: true, query: "media_type:IMAGE") { pageInfo { hasNextPage endCursor } nodes { id alt createdAt fileStatus ... on MediaImage { image { url } } } } }`, { a: after })).files;
      const have = new Set(K.media.map(m => m.id));
      K.media.push(...f.nodes.filter(x => (x.alt || "").startsWith(MEDIA_ALT) && x.image && x.image.url && !have.has(x.id)).map(toMedia));
      after = f.pageInfo.hasNextPage ? f.pageInfo.endCursor : null;
    }
    if (typeof route === "function" && route() === "images") go();
  } catch {}
}
let draftT = null, draftP = Promise.resolve();
function pushDraft() { clearTimeout(draftT); draftT = setTimeout(flushDraft, 1500) } // saved to Shopify a moment after she stops typing
function flushDraft() { clearTimeout(draftT); const v = K.draft; return draftP = draftP.then(() => setMeta([{ key: "draft", value: v }])).catch(() => {}) }
/* ---------- store ---------- */
/* added price lists: the site's starting lists (D.priceAdds) apply until Studio saves its own list for that treatment */
const withAdds = c => ({ ...(D.priceAdds || {}), ...((c && c.priceAdds) || {}) });
const PICK = c => ({ slides: c.slides, promotions: c.promotions, promoPage: c.promoPage, prices: c.prices, priceAdds: c.priceAdds || {}, images: c.images, tx: c.tx || {}, recs: c.recs || {}, ...(c.offers ? { offers: c.offers } : {}), newTx: c.newTx || [], menu: c.menu || {} });
const Store = {
  user() { return K.user },
  published() { return K.pub },
  live() { return K.pub ? K.pub.content : PICK(clone(D)) },
  draft() { return K.draft ? clone(K.draft) : clone(this.live()) },
  save(c) { K.draft = clone(c); LS.set("sublime.draft", c); pushDraft(); render.top() },
  changes() { return diff(this.live(), this.draft()) },
  async publish() {
    const c = this.draft(), ch = this.changes(), by = K.user.name, at = Date.now();
    try {
      const now = await gql(`{ shop { metafield(namespace: "${SP.ns}", key: "content") { value } } }`), cur = jparse(now.shop.metafield && now.shop.metafield.value);
      if (cur && K.pub && cur.version > K.pub.version) { toast("A newer version was published from another computer. Close and reopen Studio, then try again.", 7000); return false }
      const v = (K.pub ? K.pub.version : 0) + 1, rec = { version: v, at, by, summary: ch.list, content: c };
      const older = K.hist.filter(h => h.version !== v).slice(0, 9);
      while (older.length && new TextEncoder().encode(JSON.stringify(older)).length > 120000) older.pop(); // Shopify keeps up to 128 KB per field
      clearTimeout(draftT); await draftP;
      await setMeta([{ key: "content", value: rec }, { key: "history", value: older }, { key: "draft", value: null }]);
      K.pub = rec; K.hist = [{ ...rec }, ...older]; K.draft = null;
    } catch (e) { toast("Publishing failed: " + e.message, 6000); return false }
    try { localStorage.removeItem("sublime.draft") } catch {}
    return true;
  },
  async discard() { K.draft = null; try { localStorage.removeItem("sublime.draft") } catch {} await flushDraft() },
  history() { return K.hist },
  media() { return K.media },
  async addMedia(m) {
    const slug = (m.name || "photo").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "photo", file = `studio-${slug}-${m.id}.webp`;
    try {
      const blob = await (await fetch(m.src)).blob();
      const st = ue((await gql(`mutation($i: [StagedUploadInput!]!) { stagedUploadsCreate(input: $i) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }`,
        { i: [{ filename: file, mimeType: blob.type || "image/webp", httpMethod: "POST", resource: "IMAGE", fileSize: String(blob.size) }] })).stagedUploadsCreate).stagedTargets[0];
      const fd = new FormData(); st.parameters.forEach(p => fd.append(p.name, p.value)); fd.append("file", blob, file);
      const up = await fetch(st.url, { method: "POST", body: fd }); if (!up.ok) throw new Error("the upload was refused (" + up.status + ")");
      let f = ue((await gql(`mutation($f: [FileCreateInput!]!) { fileCreate(files: $f) { files { id alt createdAt fileStatus ... on MediaImage { image { url } } } userErrors { field message } } }`,
        { f: [{ originalSource: st.resourceUrl, contentType: "IMAGE", alt: MEDIA_ALT + (m.name || slug) }] })).fileCreate).files[0];
      for (let i = 0; i < 30 && !(f.image && f.image.url); i++) { // Shopify takes a few seconds to process a new photo
        if (f.fileStatus === "FAILED") throw new Error("Shopify couldn't process this photo");
        await new Promise(r => setTimeout(r, 1000));
        f = (await gql(`query($id: ID!) { node(id: $id) { ... on MediaImage { id alt createdAt fileStatus image { url } } } }`, { id: f.id })).node || f;
      }
      if (!(f.image && f.image.url)) throw new Error("Shopify is still processing it. Try again in a minute");
      K.local[f.image.url] = m.src; // shows straight away while Shopify's CDN warms up
      Object.assign(m, toMedia(f)); K.media.unshift(m); return true;
    } catch (e) { toast("Upload failed: " + e.message, 5000); return false }
  },
  async removeMedia(id) {
    try { ue((await gql(`mutation($ids: [ID!]!) { fileDelete(fileIds: $ids) { userErrors { field message } } }`, { ids: [id] })).fileDelete); K.media = K.media.filter(x => x.id !== id) }
    catch (e) { toast("Couldn't delete: " + e.message) }
  },
  async renameMedia(id, name) {
    try { ue((await gql(`mutation($f: [FileUpdateInput!]!) { fileUpdate(files: $f) { userErrors { field message } } }`, { f: [{ id, alt: MEDIA_ALT + name }] })).fileUpdate); const m = K.media.find(x => x.id === id); if (m) m.name = name; return true }
    catch (e) { toast("Couldn't rename: " + e.message); return false }
  },
  async removeMediaMany(ids) { // in groups of 50; returns how many were deleted
    let n = 0;
    for (let i = 0; i < ids.length; i += 50) {
      const part = ids.slice(i, i + 50);
      ue((await gql(`mutation($ids: [ID!]!) { fileDelete(fileIds: $ids) { deletedFileIds userErrors { field message } } }`, { ids: part })).fileDelete);
      const gone = new Set(part); K.media = K.media.filter(x => !gone.has(x.id)); n += part.length;
      const el = document.getElementById("upProg"); if (el) el.textContent = `${n} of ${ids.length} deleted`;
    }
    return n;
  }
};
function diff(a, b) {
  const list = [], n = { slides: 0, promotions: 0, prices: 0, images: 0, promoPage: 0, texts: 0 };
  const byId = arr => Object.fromEntries((arr || []).map(x => [x.id, x]));
  for (const k of ["slides", "promotions"]) {
    const A = byId(a[k]), B = byId(b[k]);
    for (const id in B) if (!A[id]) { n[k]++; list.push(`Added ${k === "slides" ? "banner" : "promotion"} “${B[id].name || stripStar(B[id].title)}”`) } else if (JSON.stringify(A[id]) !== JSON.stringify(B[id])) { n[k]++; list.push(`Edited ${k === "slides" ? "banner" : "promotion"} “${B[id].name || stripStar(B[id].title)}”`) }
    for (const id in A) if (!B[id]) { n[k]++; list.push(`Removed ${k === "slides" ? "banner" : "promotion"} “${A[id].name || stripStar(A[id].title)}”`) }
    if ((a[k] || []).map(x => x.id).join() !== (b[k] || []).map(x => x.id).join() && !list.some(l => l.includes("Added") || l.includes("Removed"))) { n[k]++; list.push(`Reordered ${k === "slides" ? "banners" : "promotions"}`) }
  }
  if (JSON.stringify(a.promoPage) !== JSON.stringify(b.promoPage)) { n.promoPage++; list.push("Edited the Promotions page header") }
  for (const s of new Set([...Object.keys(a.prices || {}), ...Object.keys(b.prices || {})])) if (JSON.stringify((a.prices || {})[s]) !== JSON.stringify((b.prices || {})[s])) { n.prices++; list.push(`Updated prices: ${tName(s)}`) }
  const aA = withAdds(a), bA = withAdds(b);
  { const ra = { ...(D.recs || {}), ...(a.recs || {}) }, rb = { ...(D.recs || {}), ...(b.recs || {}) }; for (const s of new Set([...Object.keys(ra), ...Object.keys(rb)])) if (JSON.stringify(ra[s] || []) !== JSON.stringify(rb[s] || [])) list.push(`Updated recommended products: ${tName(s)}`) }
  for (const s of new Set([...Object.keys(aA), ...Object.keys(bA)])) if (JSON.stringify(aA[s] || {}) !== JSON.stringify(bA[s] || {}) && !list.includes(`Updated prices: ${tName(s)}`)) { n.prices++; list.push(`Updated prices: ${tName(s)}`) }
  for (const s of new Set([...Object.keys(a.images || {}), ...Object.keys(b.images || {})])) if (JSON.stringify((a.images || {})[s]) !== JSON.stringify((b.images || {})[s])) { n.images++; list.push(`Changed image: ${((b.images || {})[s] || (a.images || {})[s]).label}`) }
  { const aT = withTx(a), bT = withTx(b); for (const s of new Set([...Object.keys(aT), ...Object.keys(bT)])) if (JSON.stringify(aT[s] || {}) !== JSON.stringify(bT[s] || {})) { n.prices++; list.push(`Updated sections: ${tName(s)}`) } }
  for (const s of new Set([...Object.keys(a.texts || {}), ...Object.keys(b.texts || {})])) if (JSON.stringify((a.texts || {})[s]) !== JSON.stringify((b.texts || {})[s])) { const t = (b.texts || {})[s] || (a.texts || {})[s], w = String(t.from || "").slice(0, 48); n.texts++; list.push(`${(b.texts || {})[s] ? "Changed" : "Restored"} text: “${w}${String(t.from || "").length > 48 ? "…" : ""}”${t.where ? " · " + t.where : ""}`) }
  for (const [k, l] of [["packages", "Packages"], ["memberships", "Memberships"], ["gifts", "Gift cards"]]) { const o = c => JSON.stringify(((c.offers || {})[k]) || (D.offers || {})[k] || []); if (o(a) !== o(b)) { n.prices++; list.push(`Updated ${l}`) } }
  { const na = a.newTx || [], nb = b.newTx || []; for (const t of nb) { const o = na.find(x => x.slug === t.slug); if (!o) list.push(`Added a treatment: ${t.name}`); else if (JSON.stringify(o) !== JSON.stringify(t)) list.push(`Edited the treatment ${t.name}`) } for (const t of na) if (!nb.some(x => x.slug === t.slug)) list.push(`Removed the treatment ${t.name}`) }
  if (JSON.stringify(a.menu || {}) !== JSON.stringify(b.menu || {})) list.push("Changed the treatments menu");
  return { n, list, count: list.length };
}
const stripStar = s => String(s || "").replace(/\*/g, "");
const tName = slug => (D.treatments.find(t => t.slug === slug) || (Store.draft().newTx || []).find(t => t.slug === slug) || {}).name || slug;
const status = x => x.hidden ? ["Hidden", "end"] : x.end && x.end < today() ? ["Ended " + fmtDate(x.end), "end"] : x.start && x.start > today() ? ["Starts " + fmtDate(x.start), "soon"] : ["Live" + (x.end ? " · until " + fmtDate(x.end) : ""), "live"];
const uid = p => p + Math.random().toString(36).slice(2, 8);

/* ---------- icons ---------- */
const I = {
  home: '<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  banner: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 16 5-5 4 4 3-3 6 6"/>',
  promo: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="8" cy="8" r="1.5"/>',
  price: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  page: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8s-1.5-5-5-5a2.5 2.5 0 0 0 0 5zM12 8s1.5-5 5-5a2.5 2.5 0 0 1 0 5z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a4.9 4.9 0 0 0 0 7M15.5 8.5a4.9 4.9 0 0 1 0 7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  conv: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  report: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
const NAV = [
  ["grp", "Website"], ["overview", "Home", "home"], ["banners", "Banners", "banner"], ["promotions", "Promotions", "promo"], ["offers", "Offers", "gift"], ["prices", "Prices", "price"], ["menu", "Treatments menu", "menu"], ["txpages", "Treatment pages", "page"], ["images", "Images", "image"], ["journal", "Journal", "report"], ["history", "Publish history", "hist"],
  ["grp", "Insights"], ["live", "Live now", "live"], ["analytics", "Analytics", "chart"], ["conversions", "Bookings & sales", "conv"],
  ["grp", "Shop"], ["shop", "Sales", "bag"], ["products", "Products", "box"], ["customers", "Customers", "user"], ["reports", "Reports", "report"],
  ["grp", "Email"], ["campaigns", "Campaigns", "mail"], ["subscribers", "Subscribers", "people"], ["automations", "Automations", "bolt"]
].filter(n => n[0] === "grp" ? n[1] === "Website" : ["overview", "banners", "promotions", "offers", "prices", "menu", "txpages", "images", "journal", "history"].includes(n[0])); // Shopify: orders, customers and email are in Shopify admin
const SUBS = {
  edit: [["banners", "Banners"], ["promotions", "Promotions"], ["offers", "Offers"], ["prices", "Prices"], ["menu", "Treatments menu"], ["txpages", "Treatment pages"], ["images", "Images"], ["journal", "Journal"], ["history", "History"]],
  ins: [["live", "Live now"], ["analytics", "Analytics"], ["conversions", "Bookings & sales"]],
  shop: [["shop", "Sales"], ["products", "Products"], ["customers", "Customers"], ["reports", "Reports"]],
  email: [["campaigns", "Campaigns"], ["subscribers", "Subscribers"], ["automations", "Automations"]]
};
const groupOf = r => Object.keys(SUBS).find(g => SUBS[g].some(x => x[0] === r)) || (/^email-/.test(r) ? "email" : null);
const EDIT = ["banners", "promotions", "offers", "prices", "menu", "txpages", "images", "history"];

/* ---------- toast / sheet ---------- */
let tt, quietToast = false; function toast(m, ms = 2600) { if (quietToast) return; const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), ms) }
function sheet(title, body, foot) { $("#shTitle").textContent = title; $("#shIn").innerHTML = body; $("#shFoot").innerHTML = foot || ""; $("#sheet").hidden = false; document.body.style.overflow = "hidden"; setTimeout(() => { const f = $("#shIn input,#shIn textarea"); if (f && matchMedia("(min-width:901px)").matches) f.focus() }, 60) }
function closeSheet() { $("#sheet").hidden = true; document.body.style.overflow = "" }
document.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet() });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet() });

/* ---------- image upload: resized in the browser to WebP ---------- */
function pickFile() { return new Promise(res => { const f = $("#file"); f.value = ""; f.onchange = () => res(f.files[0] || null); f.click() }) }
async function resize(file, max = 1600, q = .82) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url; await img.decode();
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url); return c.toDataURL("image/webp", q);
}
async function upload() {
  const f = await pickFile(); if (!f) return null;
  if (!/^image\//.test(f.type)) { toast("That file isn't an image."); return null }
  toast("Preparing image…", 1500);
  const data = await resize(f), m = { id: uid("m"), src: data, name: f.name.replace(/\.[^.]+$/, ""), at: Date.now() };
  return (await Store.addMedia(m)) ? m : null;
}
/* folder upload: a whole folder at once; each photo is tagged with the folder name ("Products · name") so Uploads can show one group at a time */
/* uploads are grouped by the folder they came from ("Products", "2023"…): the name starts "Group · " */
const YR = m => { const x = /^([^·]{1,40}?) · (.*)$/.exec(m.name || ""); return x ? { year: x[1], base: x[2] } : { year: "", base: m.name || "" } };
const thumb = u => /cdn\.shopify\.com|\/cdn\/shop\//.test(u) ? u + (u.includes("?") ? "&" : "?") + "width=360" : u;
let upYear = "all";
const UPF = { busy: false, done: 0, total: 0, skipped: 0, failed: [] };
function pickFolder() { return new Promise(res => { const f = document.createElement("input"); f.type = "file"; f.multiple = true; f.webkitdirectory = true; f.onchange = () => res([...f.files]); f.click() }) }
async function uploadFolder() {
  if (UPF.busy) return;
  const files = await pickFolder(); if (!files.length) return;
  const isImg = f => /^image\//.test(f.type) && /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name);
  const top = (files[0].webkitRelativePath || "").split("/")[0];
  const year = (prompt("Name this group of photos (for example Products or Before & after):", top) || "").replace(/·/g, "").trim().slice(0, 40);
  if (!year) return;
  const have = new Set(Store.media().map(m => m.name)), base = f => f.name.replace(/\.[^.]+$/, "");
  const todo = files.filter(isImg).filter(f => !have.has(`${year} · ${base(f)}`)); // already uploaded: skipped, so it can be run again
  Object.assign(UPF, { busy: true, done: 0, total: todo.length, skipped: files.length - todo.length, failed: [] }); upYear = year; go();
  quietToast = true; // one summary at the end, not a toast per photo
  let i = 0; const worker = async () => { while (i < todo.length) { const f = todo[i++];
    try { const m = { id: uid("m"), src: await resize(f, 2000, .84), name: `${year} · ${base(f)}`, at: Date.now() }; if (!(await Store.addMedia(m))) UPF.failed.push(f.name) }
    catch { UPF.failed.push(f.name) }
    UPF.done++; const el = $("#upProg"); if (el) el.textContent = `${UPF.done} of ${UPF.total} uploaded`; } };
  await Promise.all([worker(), worker(), worker()]);
  quietToast = false; UPF.busy = false;
  toast(`${year}: ${UPF.done - UPF.failed.length} uploaded${UPF.failed.length ? `, ${UPF.failed.length} didn't (see Uploads)` : ""}.`, 6000); go();
}
/* deleting uploads: photos still used on the website (published or in the draft) are always kept */
const onSite = () => { const used = JSON.stringify([Store.live(), Store.draft()]); return m => used.includes(String(m.src).split("?")[0].split("/").pop()) };
/* photo search: every word typed must appear in the photo's name or group ("acne before", "serum") */
const words = t => String(t || "").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[-_·.]+/g, " ");
const findIn = (root, q) => { const w = words(q).split(/\s+/).filter(Boolean); let n = 0;
  root.querySelectorAll("[data-q]").forEach(el => { const ok = w.every(x => el.dataset.q.includes(x)); el.hidden = !ok; n += ok });
  const none = root.querySelector(".nofind"); if (none) none.hidden = !!n || !w.length; return n };
let upQ = "";
document.addEventListener("input", e => { if (e.target.id === "upFind") { upQ = e.target.value; findIn(e.target.closest(".card"), upQ) } }); // live search in Your uploads (filters in place, so typing never loses focus)
let SEL = null; // Set of selected upload ids while "Select" is on
async function deleteYear(year) { return deleteSome(Store.media().filter(m => YR(m).year === year), `in “${year}”`, year) }
async function deleteSome(all, where, year) {
  const used = onSite(), inUse = all.filter(used), del = all.filter(m => !inUse.includes(m)), s = n => n > 1 ? "s" : "";
  if (!del.length) return toast(inUse.length ? `${inUse.length > 1 ? `All ${inUse.length} photos` : "That photo"} ${where} ${inUse.length > 1 ? "are" : "is"} used on the website, so none were deleted.` : `No photos ${where}.`, 5000);
  if (!confirm(`Delete ${del.length} photo${s(del.length)} ${where}?${inUse.length ? `\n\n${inUse.length} used on the website will be kept.` : ""}\n\nThis can't be undone.`)) return;
  UPF.busy = true; UPF.done = 0; UPF.total = del.length; go(); const el = $("#upProg"); if (el) el.textContent = `0 of ${del.length} deleted`;
  try {
    const n = Store.removeMediaMany ? await Store.removeMediaMany(del.map(m => m.id)) : (await Promise.all(del.map(m => Store.removeMedia(m.id)))).length;
    toast(`Deleted ${n} photo${s(n)}.${inUse.length ? ` Kept ${inUse.length} used on the website.` : ""}`, 6000);
  } catch (e) { toast("Couldn't delete them all: " + e.message, 6000) }
  UPF.busy = false; SEL = null; if (upYear !== "all" && !Store.media().some(m => upYear === "none" ? !YR(m).year : YR(m).year === upYear)) upYear = "all"; go();
}
// every image she can choose from: her uploads + the site's own photos
function library() {
  const site = new Set([...D.slides.map(s => s.img), ...Object.values(D.images).map(i => i.src)]);
  return [...Store.media().map(m => ({ src: m.src, name: m.name, mine: true, id: m.id })), ...[...site].map(s => ({ src: s, name: s.split("/").pop() }))];
}
function inlinePicker(box, cur, done) { // opens under "Change image" inside the same panel
  if (!box.hidden) { box.hidden = true; return }
  const lib = library();
  box.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button class="b-pri b-sm" data-up>Upload new image</button><span class="note">or pick one below</span></div>
    ${lib.length > 12 ? `<input type="search" class="find" placeholder="Search photos (for example: acne, serum, laser)" autocomplete="off">` : ""}
    <div class="pick">${lib.map((m, i) => `<button data-i="${i}" data-q="${esc(words(m.name))}" class="${m.src === cur ? "on" : ""}" title="${esc(m.name)}"><img loading="lazy" src="${src(m.src)}" alt="${esc(m.name)}"></button>`).join("")}</div><p class="note nofind" hidden>No photos match. Try fewer words.</p>`;
  box.hidden = false;
  const f = box.querySelector(".find"); if (f) f.oninput = () => findIn(box, f.value);
  box.onclick = async e => {
    e.preventDefault();
    if (e.target.closest("[data-up]")) { const m = await upload(); if (m) { done(m.src); box.hidden = true } return }
    const b = e.target.closest("[data-i]"); if (b) { done(lib[+b.dataset.i].src); box.hidden = true }
  };
}

/* ---------- shell ---------- */
const PAGES_LINKS = [["Book a free consultation", "book.html#consult"], ["Promotions", "promotions.html"], ["Memberships", "memberships.html"], ["Packages", "packages.html"], ["Gift cards", "gift-cards.html"], ["Shop", "shop.html"], ["Treatments", "treatments.html"], ["Skin concerns", "concerns.html"], ["Find your treatment (home)", "#concerns"], ["Contact", "contact.html"], ["About", "about.html"], ...D.treatments.map(t => [t.name, "treatment.html?p=" + encodeURIComponent(t.slug)])];
const render = {
  top() {
    const r = route(), ch = Store.changes(), p = Store.published(), title = (NAV.find(n => n[0] === r) || [])[1] || (/^email-/.test(r) ? "Email" : "Home");
    $("#top").innerHTML = `<h1>${title === "Home" ? greet() : esc(title)}</h1>
      <div class="pub"><span class="state ${ch.count ? "" : "clean"}"><i></i><span>${ch.count ? `${ch.count} unpublished change${ch.count > 1 ? "s" : ""}` : p ? "Published " + ago(p.at) : "Everything is live"}</span></span>
      ${ch.count ? `<button class="b-ghost b-sm" id="pvBtn">Preview</button><button class="b-pri b-sm" id="pubBtn">Publish</button>` : ""}</div>`;
    const dot = ch.count ? `<span class="dot">${ch.count}</span>` : "";
    $("#nav").innerHTML = NAV.map(n => n[0] === "grp" ? `<span class="mono grp">${n[1]}</span>` : `<a href="#${n[0]}" class="${r === n[0] ? "on" : ""}">${svg(n[2])}${n[1]}${n[0] === "history" ? dot : ""}</a>`).join("");
    const g = groupOf(r);
    $("#tabs").innerHTML = [["overview", "Home", "home", null], ["banners", "Edit", "edit", "edit"], ...(LIVE ? [] : [["campaigns", "Email", "mail", "email"]])]
      .map(t => `<a href="#${t[0]}" class="${r === t[0] || (t[3] && g === t[3]) ? "on" : ""}">${svg(t[2])}${t[1]}${t[0] === "banners" ? dot : ""}</a>`).join("");
    const pb = $("#pubBtn"); if (pb) pb.onclick = publishFlow;
    const pv = $("#pvBtn"); if (pv) pv.onclick = () => openSite("index.html");
  }
};
const subnav = r => { const g = groupOf(r); return g ? `<div class="subnav">${SUBS[g].map(([k, l]) => `<a href="#${k}" class="${r === k || (g === "email" && /^email-/.test(r) && k === "campaigns") ? "on" : ""}">${l}</a>`).join("")}</div>` : "" };
function greet() { const h = new Date().getHours(), n = ((Store.user() || {}).name || "").split(" ")[0]; return (h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") + (n ? `, <i>${esc(n)}</i>` : "") }
const route = () => (location.hash.slice(1) || "overview").split("/")[0];

function publishFlow() {
  const ch = Store.changes(), d = Store.draft(), problems = validate(d);
  sheet("Publish changes", `${problems.length ? `<div class="banner-note" style="background:#fbecea;color:var(--bad)"><div><b>Fix before publishing</b><br>${problems.map(esc).join("<br>")}</div></div>` : ""}
    <p class="lead">These go live on the website:</p><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px">${ch.list.map(l => `<li>${esc(l)}</li>`).join("")}</ul>
    ${LIVE ? `<p class="note" style="margin:0">Visitors see the update straight away.</p>` : `<div class="banner-note"><div><b>Local preview mode.</b> Publishing updates the site in this browser only.</div></div>`}`,
    `<button class="b-ghost b-bad sp" id="discard">Discard changes</button><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="goPub" ${problems.length ? "disabled" : ""}>Publish now</button>`);
  $("#goPub").onclick = async () => { const b = $("#goPub"); b.disabled = true; b.textContent = "Publishing…"; if (await Store.publish()) { closeSheet(); toast("Published. The website is updated."); go() } else { b.disabled = false; b.textContent = "Publish now" } };
  $("#discard").onclick = async () => { if (confirm("Discard all unpublished changes? This can't be undone.")) { await Store.discard(); closeSheet(); toast("Changes discarded"); go() } };
}
function validate(d) {
  const p = [];
  d.slides.forEach((s, i) => { if (!stripStar(s.title).trim()) p.push(`Banner ${i + 1} needs a title.`); if (!s.alt.trim()) p.push(`Banner “${stripStar(s.title)}” needs an image description.`); if (s.start && s.end && s.end < s.start) p.push(`Banner “${stripStar(s.title)}” ends before it starts.`) });
  if (!d.slides.some(s => SITEish.live(s))) p.push("At least one banner must be live on the home page.");
  d.promotions.forEach(x => { if (!x.name.trim()) p.push("A promotion is missing its name."); if (!String(x.price).trim()) p.push(`“${x.name}” needs a price.`); if (x.start && x.end && x.end < x.start) p.push(`“${x.name}” ends before it starts.`) });
  for (const [s, gs] of Object.entries(d.prices)) gs.forEach(g => g.forEach(r => { if (r.item.trim() && !r.price.trim()) p.push(`${tName(s)}: “${r.item}” has no price.`) }));
  return p;
}
const SITEish = { live: x => !x.hidden && (!x.start || x.start <= today()) && (!x.end || x.end >= today()) };
function preview(path = "index.html") {
  sheet("Preview", `<div class="seg" id="pvSeg"><button class="on" data-w="390">Phone</button><button data-w="1280">Laptop</button></div>
    <div class="seg" id="pvPg">${[["Home", "index.html"], ["Promotions", "promotions.html"], ["Laser hair removal", "treatment.html?p=laser-treatments%2Flaser-hair-removal"]].map(([l, p]) => `<button data-p="${p}" class="${p === path ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="frame" id="pvFrame"></div>`, `<span class="sp note">Unpublished changes, as visitors will see them.</span><button class="b-sec" data-close>Close</button>`);
  $(".sh-body").style.width = "min(1000px,calc(100% - 20px))";
  let w = 390, p = path;
  const draw = () => { const box = $("#pvFrame"), avail = box.clientWidth || 900, sc = Math.min(1, avail / w); box.innerHTML = `<div style="width:${w * sc}px;height:${Math.min(760, innerHeight - 260)}px;overflow:hidden;border-radius:20px"><iframe src="${(window.SU || (x => x))(p)}${p.includes("?") ? "&" : "?"}preview=draft" style="width:${w}px;height:${Math.min(760, innerHeight - 260) / sc}px;transform:scale(${sc});transform-origin:0 0"></iframe></div>` };
  $("#pvSeg").onclick = e => { const b = e.target.closest("[data-w]"); if (!b) return; $$("#pvSeg button").forEach(x => x.classList.toggle("on", x === b)); w = +b.dataset.w; draw() };
  $("#pvPg").onclick = e => { const b = e.target.closest("[data-p]"); if (!b) return; $$("#pvPg button").forEach(x => x.classList.toggle("on", x === b)); p = b.dataset.p; draw() };
  requestAnimationFrame(draw);
}

/* ---------- Home ---------- */
const V = {};
V.overview = () => {
  const d = Store.draft(), liveS = d.slides.filter(SITEish.live), liveP = d.promotions.filter(SITEish.live), soon = [...d.slides, ...d.promotions].filter(x => x.end && x.end >= today() && (new Date(x.end) - new Date(today())) / 864e5 <= 7 && !x.hidden);
  const q = window.Insights ? Insights.quick() : null, ch = Store.changes();
  return `${ch.count ? `<div class="banner-note"><div><b>You have ${ch.count} unpublished change${ch.count > 1 ? "s" : ""}.</b> Preview them, then hit Publish when you're happy.</div></div>` : ""}
  ${q ? `<section><div class="card-h" style="margin-bottom:12px"><h2 style="font-size:15px">Your website · last 7 days</h2>${q.sample ? '<span class="chip sample plain">Sample data</span>' : ""}<a class="b-ghost b-sm" href="#analytics">See analytics →</a></div>
    <div class="kpis">${q.tiles.map(t => `<a class="kpi" href="${t.href}" style="text-decoration:none"><span class="mono">${t.l}</span><b>${t.v}</b><small>${t.s}</small>${t.sp || ""}</a>`).join("")}</div></section>` : ""}
  <div class="grid2">
    <section class="card"><div class="card-h"><h2>Home page banners</h2><a class="b-ghost b-sm" href="#banners">Edit</a><p>${liveS.length} showing now, rotating every few seconds.</p></div>
      <div class="items">${liveS.map(s => `<a class="item" href="#banners" style="text-decoration:none;padding:6px"><img class="th" src="${src(s.img)}" alt=""><span class="tx"><b>${esc(stripStar(s.title))}</b><small>${esc(s.tag)}</small></span></a>`).join("")}</div></section>
    <section class="card"><div class="card-h"><h2>Promotions</h2><a class="b-ghost b-sm" href="#promotions">Edit</a><p>${liveP.length ? `${liveP.length} offers on the Promotions page.` : "No promotions running."}</p></div>
      <div class="items">${liveP.map(x => `<a class="item" href="#promotions" style="text-decoration:none;padding:8px 10px"><span class="tx"><b>${esc(x.name)}</b><small>${esc(x.includes)}</small></span><span class="price">$${esc(x.price)}${x.was ? `<s>$${esc(x.was)}</s>` : ""}</span></a>`).join("") || `<div class="empty">Add an offer and it appears on the site.</div>`}</div>
      ${soon.length ? `<div class="banner-note" style="margin-top:14px"><div><b>Ending soon:</b> ${soon.map(x => esc(x.name || stripStar(x.title)) + " (" + fmtDate(x.end) + ")").join(", ")}. They come down on their own.</div></div>` : ""}</section>
  </div>
  <section class="card"><div class="card-h"><h2>Quick actions</h2></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="b-sec" data-act="newPromo">+ New promotion</button><button class="b-sec" data-act="newSlide">+ New banner</button><a class="b-sec" href="#prices">Change a price</a><a class="b-sec" href="#images">Swap a photo</a><a class="b-sec" href="https://shop.sublimemedispa.com/" target="_blank" rel="noopener">View website ↗</a></div></section>`;
};

const SETUP = [];

/* ---------- Banners ---------- */
V.banners = () => {
  const d = Store.draft();
  return `<section class="card"><div class="card-h"><h2>Home page banners</h2><button class="b-pri b-sm" data-act="newSlide">+ Add banner</button><p>The big rotating card at the top of the home page. Drag to change the order. Banners with dates go up and come down on their own.</p></div>
    <div class="items" id="list">${d.slides.map((s, i) => { const [st, c] = status(s); return `<div class="item" draggable="true" data-i="${i}"><span class="handle" title="Drag to reorder">⋮⋮</span><img class="th" src="${src(s.img)}" alt=""><span class="tx" data-edit="${i}"><b>${esc(stripStar(s.title))}</b><small>${esc(s.tag)}${s.cta ? " · " + esc(s.cta) : ""}</small></span><span class="chip ${c}">${st}</span>
      <span class="acts"><button class="ic" data-up="${i}" ${i ? "" : "disabled"} aria-label="Move up">↑</button><button class="ic" data-dn="${i}" ${i < d.slides.length - 1 ? "" : "disabled"} aria-label="Move down">↓</button><button class="b-ghost b-sm" data-edit="${i}">Edit</button></span></div>` }).join("")}</div></section>`;
};
function slideForm(s, i) {
  const opt = (v) => PAGES_LINKS.map(([l, p]) => `<option value="${esc(p)}" ${p === v ? "selected" : ""}>${esc(l)}</option>`).join("") + (v && !PAGES_LINKS.some(x => x[1] === v) ? `<option value="${esc(v)}" selected>${esc(v)}</option>` : "");
  return `<div class="prev" id="slPrev"></div>
  <label class="f"><span>Small line above the title</span><input data-k="tag" value="${esc(s.tag)}" maxlength="60" placeholder="e.g. Holiday gifting · Until Dec 31"></label>
  <label class="f"><span>Title</span><input data-k="title" value="${esc(s.title)}" maxlength="70"><small>Put a word between *stars* to show it in light italic, like the rest of the site.</small></label>
  <label class="f"><span>Short description (optional)</span><textarea data-k="sub" maxlength="160">${esc(s.sub)}</textarea></label>
  <div class="f"><span>Image</span><div class="imgf"><img id="slImg" src="${src(s.img)}" alt=""><div><button class="b-sec b-sm" id="slPick">Change image</button></div></div><div id="slLib" hidden></div></div>
  <label class="f"><span>Image description</span><input data-k="alt" value="${esc(s.alt)}" maxlength="120" placeholder="What's in the photo, for screen readers and Google"></label>
  <div class="f2"><label class="f"><span>Button text</span><input data-k="cta" value="${esc(s.cta)}" maxlength="32"></label><label class="f"><span>Button goes to</span><select data-k="link">${opt(s.link)}</select></label></div>
  <div class="f2"><label class="f"><span>Second link (optional)</span><input data-k="cta2" value="${esc(s.cta2)}" maxlength="32"></label><label class="f"><span>Goes to</span><select data-k="link2"><option value="">None</option>${opt(s.link2)}</select></label></div>
  <div class="f2"><label class="f"><span>Show from</span><input type="date" data-k="start" value="${esc(s.start)}"></label><label class="f"><span>Until</span><input type="date" data-k="end" value="${esc(s.end)}"></label></div>
  <label class="chk"><input type="checkbox" data-k="hidden" ${s.hidden ? "checked" : ""}> Hide this banner for now</label>`;
}
function editSlide(i, isNew) {
  const d = Store.draft(), s = isNew ? { id: uid("s"), tag: "", title: "", sub: "", img: D.slides[0].img, alt: "", cta: "Book now", link: "book.html#consult", cta2: "", link2: "", start: "", end: "" } : clone(d.slides[i]);
  sheet(isNew ? "New banner" : "Edit banner", slideForm(s, i), `${isNew ? "" : `<button class="b-ghost b-bad sp" id="del">Delete</button><button class="b-ghost" id="dup">Duplicate</button>`}<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="ok">${isNew ? "Add banner" : "Done"}</button>`);
  const pv = () => { $("#slPrev").innerHTML = `<img src="${src(s.img)}" alt=""><div><small>${esc(s.tag)}</small><b>${rich(s.title) || "Your title"}</b>${s.sub ? `<p>${esc(s.sub)}</p>` : ""}${s.cta ? `<span>${esc(s.cta)}</span>` : ""}</div>` };
  pv();
  $("#shIn").oninput = e => { const k = e.target.dataset.k; if (!k) return; s[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; pv() };
  $("#slPick").onclick = () => inlinePicker($("#slLib"), s.img, v => { s.img = v; $("#slImg").src = src(v); pv() });
  $("#ok").onclick = () => { if (!stripStar(s.title).trim()) return toast("Give the banner a title."); const c = Store.draft(); isNew ? c.slides.push(s) : (c.slides[i] = s); Store.save(c); closeSheet(); go(); toast(isNew ? "Banner added. Publish to put it live." : "Saved. Publish to put it live.") };
  const del = $("#del"); if (del) del.onclick = () => { if (!confirm("Delete this banner?")) return; const c = Store.draft(); c.slides.splice(i, 1); Store.save(c); closeSheet(); go(); toast("Banner removed") };
  const dup = $("#dup"); if (dup) dup.onclick = () => { const c = Store.draft(); c.slides.splice(i + 1, 0, { ...clone(s), id: uid("s"), title: s.title + " (copy)" }); Store.save(c); closeSheet(); go(); toast("Duplicated") };
}
/* ---------- Promotions ---------- */
V.promotions = () => {
  const d = Store.draft(), pp = d.promoPage;
  return `<section class="card"><div class="card-h"><h2>Offers</h2><button class="b-pri b-sm" data-act="newPromo">+ New promotion</button><p>Shown as cards on the Promotions page. Set an end date and the offer comes down on its own.</p></div>
    <div class="items">${d.promotions.map((x, i) => { const [st, c] = status(x); return `<div class="item np" data-i="${i}"><span class="tx" data-pedit="${i}"><b>${esc(x.name)}${x.featured ? ' <span class="chip plain" style="background:#f6eedc;color:var(--gold-d);height:20px;font-size:10.5px">Featured</span>' : ""}</b><small>${esc(x.label)} · ${esc(x.includes)}</small></span><span class="price">$${esc(x.price)}${x.was ? `<s>$${esc(x.was)}</s>` : ""}</span><span class="chip ${c}">${st}</span>
      <span class="acts"><button class="ic" data-pup="${i}" ${i ? "" : "disabled"} aria-label="Move up">↑</button><button class="ic" data-pdn="${i}" ${i < d.promotions.length - 1 ? "" : "disabled"} aria-label="Move down">↓</button><button class="b-ghost b-sm" data-pedit="${i}">Edit</button></span></div>` }).join("") || `<div class="empty">No promotions yet.</div>`}</div></section>
  <section class="card"><div class="card-h"><h2>Promotions page header</h2><button class="b-ghost b-sm" data-act="ppEdit">Edit</button><p>The title and intro at the top of the Promotions page.</p></div>
    <div style="display:flex;flex-direction:column;gap:6px"><span class="mono" style="color:var(--gold-d)">${esc(pp.kicker)}</span><span style="font-size:24px;font-weight:300;color:var(--green)">${rich(pp.title)}</span><span style="color:var(--ink2);max-width:640px">${esc(pp.text)}</span></div></section>`;
};
function editPromo(i, isNew) {
  const d = Store.draft(), x = isNew ? { id: uid("p"), label: "", name: "", includes: "", price: "", was: "", note: "", desc: "", featured: false, start: today(), end: "" } : clone(d.promotions[i]);
  const saving = () => { const a = parseFloat(String(x.price).replace(/[^\d.]/g, "")), b = parseFloat(String(x.was).replace(/[^\d.]/g, "")); return a && b && b > a ? `They save $${(b - a).toFixed(0)} (${Math.round((1 - a / b) * 100)}% off)` : "" };
  sheet(isNew ? "New promotion" : "Edit promotion", `
    <label class="f"><span>Name</span><input data-k="name" value="${esc(x.name)}" maxlength="50" placeholder="e.g. BelaGen Glow"></label>
    <label class="f"><span>Category line</span><input data-k="label" value="${esc(x.label)}" maxlength="40" placeholder="e.g. Laser hair removal"></label>
    <label class="f"><span>What's included</span><input data-k="includes" value="${esc(x.includes)}" maxlength="80" placeholder="e.g. Lower legs · Brazilian · Underarms"></label>
    <div class="f2"><label class="f"><span>Price ($)</span><input data-k="price" inputmode="decimal" value="${esc(x.price)}" maxlength="10"></label><label class="f"><span>Regular price ($, optional)</span><input data-k="was" inputmode="decimal" value="${esc(x.was)}" maxlength="10"></label></div>
    <small class="note" id="sv">${saving()}</small>
    <label class="f"><span>Small note under the price</span><input data-k="note" value="${esc(x.note)}" maxlength="60" placeholder="e.g. Per session · 3 areas"></label>
    <label class="f"><span>Description</span><textarea data-k="desc" maxlength="320">${esc(x.desc)}</textarea></label>
    <div class="f2"><label class="f"><span>Starts</span><input type="date" data-k="start" value="${esc(x.start)}"></label><label class="f"><span>Ends</span><input type="date" data-k="end" value="${esc(x.end)}"></label></div>
    <label class="chk"><input type="checkbox" data-k="featured" ${x.featured ? "checked" : ""}> Feature this offer (gold price, highlighted card)</label>
    <label class="chk"><input type="checkbox" data-k="hidden" ${x.hidden ? "checked" : ""}> Hide for now</label>`,
    `${isNew ? "" : `<button class="b-ghost b-bad" id="del">Delete</button><button class="b-ghost" id="endNow">End now</button><button class="b-ghost" id="dup">Duplicate</button>`}<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="ok">${isNew ? "Add" : "Done"}</button>`);
  $("#shIn").oninput = e => { const k = e.target.dataset.k; if (!k) return; x[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; if (k === "price" || k === "was") $("#sv").textContent = saving() };
  const commit = msg => { const c = Store.draft(); isNew ? c.promotions.push(x) : (c.promotions[i] = x); Store.save(c); closeSheet(); go(); toast(msg) };
  $("#ok").onclick = () => { if (!x.name.trim()) return toast("Give the promotion a name."); if (!String(x.price).trim()) return toast("Add a price."); x.price = String(x.price).replace(/^\$/, ""); x.was = String(x.was).replace(/^\$/, ""); commit(isNew ? "Promotion added. Publish to put it live." : "Saved. Publish to put it live.") };
  if (!isNew) {
    $("#del").onclick = () => { if (!confirm(`Delete “${x.name}”?`)) return; const c = Store.draft(); c.promotions.splice(i, 1); Store.save(c); closeSheet(); go(); toast("Promotion removed") };
    $("#endNow").onclick = () => { const y = new Date(); y.setDate(y.getDate() - 1); x.end = y.toLocaleDateString("en-CA"); commit("Ended. Publish to take it down.") };
    $("#dup").onclick = () => { const c = Store.draft(); c.promotions.splice(i + 1, 0, { ...clone(x), id: uid("p"), name: x.name + " (copy)" }); Store.save(c); closeSheet(); go(); toast("Duplicated") };
  }
}
function editPromoPage() {
  const d = Store.draft(), pp = clone(d.promoPage);
  sheet("Promotions page header", `
    <label class="f"><span>Small line</span><input data-k="kicker" value="${esc(pp.kicker)}" maxlength="60"></label>
    <label class="f"><span>Title</span><input data-k="title" value="${esc(pp.title)}" maxlength="70"><small>*Stars* = light italic.</small></label>
    <label class="f"><span>Intro</span><textarea data-k="text" maxlength="300">${esc(pp.text)}</textarea></label>
    <label class="f"><span>Offers heading</span><input data-k="listTitle" value="${esc(pp.listTitle)}" maxlength="60"></label>
    <label class="f"><span>Note beside the heading</span><input data-k="listNote" value="${esc(pp.listNote)}" maxlength="40"></label>`,
    `<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="ok">Done</button>`);
  $("#shIn").oninput = e => { const k = e.target.dataset.k; if (k) pp[k] = e.target.value };
  $("#ok").onclick = () => { const c = Store.draft(); c.promoPage = pp; Store.save(c); closeSheet(); go(); toast("Saved. Publish to put it live.") };
}

/* ---------- Prices ---------- */
let curT = Object.keys(D.prices)[0];
V.prices = () => {
  const d = Store.draft(), L = Store.live(), tk = new Set([...Object.keys(d.prices), ...txSlugs().map(t => t.slug)]), keys = D.treatments.map(t => t.slug).filter(k => tk.has(k)), gs = d.prices[curT] || [];
  const TX = withTx(d)[curT] || {}, pk = (TX.sections || []).find(x => x.type === "table" && x.style === "compare"), sp = TX.price || [], miss = keys.filter(k => !txPriced(d, k)).length;
  const M = (D.priceMeta || {})[curT] || {}, adds = withAdds(d)[curT] || {}, Ladds = withAdds(L)[curT] || {};
  const chg = (gi, ri, r) => { const o = ((L.prices[curT] || [])[gi] || [])[ri]; return !o || o.item !== r.item || o.price !== r.price };
  const achg = (k, ri, r) => { const o = (Ladds[k] || [])[ri]; return !o || o.item !== r.item || o.price !== r.price };
  const dd = k => ((M.missing || []).find(m => m[1] === k) || [""])[0];
  const count = k => (d.prices[k] || []).flat().length + Object.values(withAdds(d)[k] || {}).flat().length + ((withTx(d)[k] || {}).price || []).length;
  const left = (M.missing || []).filter(m => !adds[m[1]]);
  const lab = (t, extra = "") => { const i = t.lastIndexOf(" · "); return `<div class="plab">${i > 0 ? `<span class="mono">${esc(t.slice(0, i))}</span>` : ""}<b>${esc(i > 0 ? t.slice(i + 3) : t)}${extra}</b></div>` };
  /* each list is named by the dropdown and section it sits in on the treatment page */
  return `<div class="split">
    <div class="tlist">${keys.map(k => `<button data-t="${esc(k)}" class="${k === curT ? "on" : ""}"><span>${esc(tName(k))}</span><small>${txPriced(d, k) ? count(k) || "" : '<span class="chip warn" title="This page shows no prices yet">No prices</span>'}</small></button>`).join("")}</div>
    <section class="card"><div class="card-h"><h2>${esc(tName(curT))}</h2><a class="b-ghost b-sm" href="https://shop.sublimemedispa.com/pages/treatment?p=${encodeURIComponent(curT)}${Store.changes().count ? "&preview=draft" : ""}#pricing" target="_blank" rel="noopener">View page ↗</a><p>Each list is one price table on the treatment page, named by the dropdown and section it sits in. Changed rows are highlighted until you publish.</p></div>
      ${txPriced(d, curT) ? "" : `<div class="pgroup xmiss"><b>This page has no prices yet.</b><p class="note" style="margin:0">Visitors see “Ask about pricing at your free consultation.” Add simple prices, or a packages table to compare options side by side. Either one shows in the side box next to “Book a consultation”.${miss > 1 ? ` ${miss} treatments have no prices yet; they're marked “No prices” in the list.` : ""}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-pri b-sm" data-sp="add">+ Add simple prices</button>${pk ? "" : `<button class="b-sec b-sm" data-sp="pk">+ Add a packages table</button>`}</div></div>`}
      ${txSlugs().some(t => t.slug === curT) ? `<div class="pgroup"><span class="mono">Side box on the treatment page</span>
        ${pk ? `<p class="note" style="margin:0">The side box shows the “${esc(pk.title || "Packages")}” table. <a href="#txpages" data-goprice="${esc(curT)}" data-gotx="1">Edit the packages table →</a></p>` : `<p class="note" style="margin:0">Shown next to “Book a consultation”. Leave it empty and the side box uses the first price list below${sp.length || gs.length ? "" : " (or says to ask at the consultation)"}.</p>
        ${sp.map((r, ri) => `<div class="prow"><input value="${esc(r.item)}" data-spi="${ri}" data-spf="item" placeholder="e.g. Single treatment" maxlength="90"><input class="pr" value="${esc(r.price)}" data-spi="${ri}" data-spf="price" placeholder="$0" maxlength="40"><button class="ic" data-sp="rm" data-spr="${ri}" title="Remove">×</button></div>`).join("")}
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-ghost b-sm" data-sp="add">+ Add a price</button><button class="b-ghost b-sm" data-sp="pk">+ Use a packages table instead</button></div>`}</div>` : ""}
      ${gs.map((g, gi) => `<div class="pgroup">${lab((M.lists || [])[gi] || `Price list ${gi + 1}`)}
        ${g.map((r, ri) => `<div class="prow ${chg(gi, ri, r) ? "chg" : ""}"><input value="${esc(r.item)}" data-g="${gi}" data-r="${ri}" data-f="item" aria-label="Item" maxlength="90"><input class="pr" value="${esc(r.price)}" data-g="${gi}" data-r="${ri}" data-f="price" aria-label="Price" maxlength="40"><button class="ic" data-rm="${gi}:${ri}" aria-label="Remove row" title="Remove">×</button></div>`).join("")}
        <button class="b-ghost b-sm" style="align-self:flex-start" data-add="${gi}">+ Add a row</button></div>`).join("")}
      ${Object.entries(adds).map(([k, rows]) => `<div class="pgroup">${lab((dd(k) ? dd(k) + " · " : "") + k, ' <small class="chip plain">New</small>')}
        ${rows.map((r, ri) => `<div class="prow ${achg(k, ri, r) ? "chg" : ""}"><input value="${esc(r.item)}" data-ak="${esc(k)}" data-r="${ri}" data-f="item" aria-label="Item" maxlength="90" placeholder="e.g. Single treatment"><input class="pr" value="${esc(r.price)}" data-ak="${esc(k)}" data-r="${ri}" data-f="price" aria-label="Price" maxlength="40" placeholder="$0"><button class="ic" data-arm="${esc(k)}" data-r="${ri}" aria-label="Remove row" title="Remove">×</button></div>`).join("")}
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-ghost b-sm" data-aadd="${esc(k)}">+ Add a row</button><button class="b-ghost b-sm" data-adel="${esc(k)}">Remove this list</button></div></div>`).join("")}
      ${left.length ? `<div class="pgroup"><span class="mono">Sections with no price list yet</span><p style="margin:0 0 6px;color:var(--mute);font-size:14px">These treatments are listed in “${esc(left[0][0])}” on the page but show no prices. Add a list and it appears right under that section.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${left.map(m => `<button class="b-sec b-sm" data-anew="${esc(m[1])}">+ ${esc(m[1])}</button>`).join("")}</div></div>` : ""}
    </section></div>
    <p class="note">Shop product prices come from Shopify: change those in your Shopify admin and they update here automatically.</p>`;
};

/* ---------- Treatment pages: sections added to a treatment page (quick facts, price box, tables, a note, a list, photos) ---------- */
const withTx = c => ({ ...(D.tx || {}), ...((c && c.tx) || {}) });
const TXT = { facts: "Quick facts", text: "Text", menu: "Treatment menu", price: "Price box", table: "Table", compare: "Comparison table", note: "Important note", list: "Bulleted list", photos: "Before & after photos" };
const txKind = x => x.type === "table" && x.style === "compare" ? "compare" : x.type;
const txNew = k => ({
  text: { type: "text", title: "", text: "", inside: "1" },
  menu: { type: "menu", title: "", intro: "", rows: [{ name: "", time: "", price: "", desc: "" }] },
  facts: { type: "facts", title: "Quick facts", rows: [{ k: "Downtime", v: "" }, { k: "Results", v: "" }, { k: "Skin types", v: "" }] },
  price: { type: "price", title: "Pricing", after: "__top", rows: [{ item: "Single treatment", price: "" }], note: "" },
  table: { type: "table", title: "", after: "__end", intro: "", head: ["Column 1", "Column 2"], rows: [["", ""]] },
  compare: { type: "table", style: "compare", title: "Packages", after: "__end", intro: "", head: ["", "Option 1", "Option 2", "Option 3"], rows: [["Price", "", "", ""], ["Visits", "", "", ""]] },
  note: { type: "note", title: "Important", after: "__end", text: "" },
  list: { type: "list", title: "", after: "__end", intro: "", items: [""] },
  photos: { type: "photos", title: "Before and after", after: "__end", imgs: [] }
})[k];
let curX = (D.treatments.find(t => t.slug !== "injectables") || {}).slug;
/* the order of the dropdowns: her saved order, else the old page's order with new sections placed where they were set to show */
const txInOrder = x => x.type !== "facts" && !(x.type === "table" && x.style === "compare");
function txOrder(T, heads) {
  const secs = (T.sections || []).filter(txInOrder), keys = [...heads.filter(h => !(T.conv || []).includes(h)).map(h => "h:" + h), ...secs.map(x => "s:" + x.id)];
  if (T.order && T.order.length) { const o = T.order.filter(k => keys.includes(k)); keys.forEach(k => { if (!o.includes(k)) o.push(k) }); return o }
  const o = heads.filter(h => !(T.conv || []).includes(h)).map(h => "h:" + h); let top = 0;
  secs.forEach(x => { const k = "s:" + x.id;
    if (x.after === "__top") o.splice(top++, 0, k);
    else { const a = x.after && x.after !== "__end" ? o.indexOf("h:" + x.after) : -1; if (a < 0) o.push(k); else { let n = a + 1; while (n < o.length && o[n].startsWith("s:")) n++; o.splice(n, 0, k) } } });
  return o;
}
/* her shop products, from the store's public product list (so new products show up), for the recommended-products picker */
let CAT = null, catP = null;
const loadCat = () => catP || (catP = (async () => { const base = (window.SP && SP.store) || "https://shop.sublimemedispa.com", all = [];
  for (let pg = 1; pg < 6; pg++) { const r = await fetch(`${base}/products.json?limit=250&page=${pg}`).then(r => r.json()).catch(() => null); const ps = (r && r.products) || []; all.push(...ps); if (ps.length < 250) break }
  CAT = all.map(p => ({ h: p.handle, t: p.title, v: p.vendor, img: ((p.images || [])[0] || {}).src || "" })); if (route() === "txpages") go() })());
const withRecs = c => ({ ...(D.recs || {}), ...((c && c.recs) || {}) });
const recSave = fn => { const c = Store.draft(), R = (c.recs = withRecs(c)), L = (R[curX] = [...(R[curX] || [])]); fn(L); Store.save(c); go() };
/* does this treatment page show any price? (side box prices, a price box or packages table, or a price list) */
const txPriced = (d, slug) => { const T = withTx(d)[slug] || {}, f = v => String(v ?? "").trim() !== "";
  if ((T.price || []).some(r => f(r.price))) return true;
  if ((T.drops || []).some(x => !x.hidden && (x.blocks || []).some(b => (b.type === "menu" && (b.rows || []).some(r => f(r.price))) || (b.type === "table" && (b.rows || []).some(r => r.some(f)) && /\$/.test(JSON.stringify(b.rows)))))) return true;
  if ((T.sections || []).some(x => !x.hidden && ((x.type === "price" && (x.rows || []).some(r => f(r.price))) || (x.type === "table" && x.style === "compare" && (x.rows || []).some(r => r.slice(1).some(f)))))) return true;
  if (((d.prices || {})[slug] || []).flat().some(r => f(r.price))) return true;
  return Object.values(withAdds(d)[slug] || {}).flat().some(r => f(r.price)) };
const txSlugs = () => [...D.treatments.filter(t => t.slug !== "injectables" && (D.txHeads || {})[t.slug]), ...(Store.draft().newTx || []).map(t => ({ slug: t.slug, name: t.name, group: t.group }))]; // + treatments she added
V.txpages = () => {
  const d = Store.draft(), T = withTx(d)[curX] || {}, drops = T.drops || PE_CACHE[curX], facts = (T.sections || []).find(x => x.type === "facts");
  const head = `<div class="card-h"><h2>${esc(tName(curX))}</h2><a class="b-ghost b-sm" href="${esc(txView(curX))}" target="_blank" rel="noopener">View page ↗</a>
      <p>These are the dropdowns on this page, top to bottom, the way visitors see them. Open one to change anything inside it. Every change waits for Publish.</p></div>`;
  let main;
  if (!drops) { if (!PE_BUSY[curX]) peLoad(curX); main = PE_BUSY[curX] === "fail" ? `<div class="empty">Couldn't open this page. <button class="b-sec b-sm" data-pe="retry">Try again</button></div>` : `<div class="empty">Opening the page…</div>` }
  else main = `${facts ? peFacts(facts) : ""}<div class="pe">${drops.map((x, di) => peDrop(x, di, drops.length)).join("") || '<div class="empty">No dropdowns yet.</div>'}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="b-pri b-sm" data-pe="adddrop">+ Add a dropdown</button>${facts ? "" : `<button class="b-ghost b-sm" data-pe="addfacts">+ Quick facts box (top of the page)</button>`}</div>`;
  return `<div class="split">
    <div class="tlist">${txSlugs().map(t => `<button data-xt="${esc(t.slug)}" class="${t.slug === curX ? "on" : ""}"><span>${esc(t.name)}</span></button>`).join("")}</div>
    <section class="card">${head}${main}
      <p class="note" style="margin:18px 0 0">The short price list in the side box next to “Book a consultation” is set on the <a href="#prices" data-goprice="${esc(curX)}">Prices screen</a>. A comparison table you add here shows in the side box instead.</p>
      ${peRecs(d)}
    </section></div>`;
};
/* ---- Treatment pages editor: each dropdown is a card that looks like the website's, holding blocks ---- */
const PE_CACHE = {}, PE_BUSY = {}, peOpen = new Set();
const BK = { text: "Paragraph", sub: "Subheading", list: "Bullet points", menu: "Price menu", table: "Table", photos: "Photo", note: "Important note" };
const bkNew = k => ({ text: { type: "text", text: "" }, sub: { type: "sub", text: "" }, list: { type: "list", items: [""] }, menu: { type: "menu", intro: "", rows: [{ name: "", time: "", price: "", desc: "" }] },
  table: { type: "table", style: "", intro: "", head: ["Column 1", "Column 2"], rows: [["", ""]] }, photos: { type: "photos", imgs: [] }, note: { type: "note", title: "Important", text: "" } })[k];
const txView = slug => { try { if (typeof SITE_COPY === "string") { const h = slug.startsWith("new/") ? slug.slice(4) : slug.split("/").pop(); return "https://sublimemedispa.com/pages/" + h } } catch (e) {} return "../treatment.html?p=" + encodeURIComponent(slug) + (Store.changes().count ? "&preview=draft" : "") };
const rowsFor = (v, min = 2) => Math.max(min, Math.min(22, String(v || "").split("\n").reduce((n, l) => n + Math.ceil((l.length + 1) / 78), 0)));
const ta = (v, path, ph, cls = "", min = 2) => `<textarea class="${cls}" rows="${rowsFor(v, min)}" ${path} placeholder="${esc(ph)}">${esc(v || "")}</textarea>`;
const ip = (v, path, ph, cls = "") => `<input class="${cls}" value="${esc(v || "")}" ${path} placeholder="${esc(ph)}">`;
function peDrop(x, di, n) {
  const id = x.id, open = peOpen.has(id), side = (x.blocks || []).some(b => b.type === "table" && b.style === "compare");
  return `<div class="pe-d${open ? " open" : ""}${x.hidden ? " off" : ""}" data-di="${di}">
    <div class="pe-h"><button class="pe-x" data-pe="tog" data-d="${di}" title="${open ? "Close" : "Open"}" aria-label="${open ? "Close" : "Open"}"></button>
      ${ip(x.title, `data-d="${di}" data-f="title"`, di === 0 ? "No title: shows as plain text at the top" : "Dropdown title", "pe-t")}
      <span class="pe-tools">${x.hidden ? '<span class="chip warn">Hidden</span>' : ""}${side ? '<span class="chip plain">Side box</span>' : ""}
        <button class="ic" data-pe="dup" data-d="${di}" title="Move up"${di ? "" : " disabled"} data-mv="-1">↑</button><button class="ic" data-pe="dmv" data-d="${di}" data-mv="1" title="Move down"${di < n - 1 ? "" : " disabled"}>↓</button>
        <button class="b-ghost b-sm" data-pe="hide" data-d="${di}">${x.hidden ? "Show" : "Hide"}</button><button class="ic" data-pe="del" data-d="${di}" title="Delete this dropdown">×</button></span></div>
    ${open ? `<div class="pe-b">${(x.blocks || []).map((b, bi, all) => peBlock(b, di, bi, all.length)).join("")}
      <div class="pe-add"><span class="mono">Add</span>${Object.entries(BK).map(([k, v]) => `<button class="b-ghost b-sm" data-pe="addb" data-d="${di}" data-k="${k}">+ ${v}</button>`).join("")}</div>
      <label class="chk" style="margin-top:4px"><input type="checkbox" data-d="${di}" data-f="open"${x.open ? " checked" : ""}> Open when the page loads</label></div>` : ""}</div>`;
}
function peBlock(b, di, bi, n) {
  const P = (f, extra = "") => `data-d="${di}" data-b="${bi}" data-f="${f}"${extra}`, R = (f, r, extra = "") => P(f, ` data-r="${r}"${extra}`);
  const tools = `<span class="pe-bt"><span class="mono">${b.type === "table" && b.style === "compare" ? "Comparison table · side box" : BK[b.type] || b.type}</span><button class="ic" data-pe="bmv" ${P("", ' data-mv="-1"')} title="Move up"${bi ? "" : " disabled"}>↑</button><button class="ic" data-pe="bmv" ${P("", ' data-mv="1"')} title="Move down"${bi < n - 1 ? "" : " disabled"}>↓</button><button class="ic" data-pe="bdel" ${P("")} title="Remove">×</button></span>`;
  let body = "";
  if (b.type === "text") body = ta(b.text, P("text"), "Write a paragraph. A blank line starts a new one.", "pe-p", 2);
  if (b.type === "sub") body = ip(b.text, P("text"), "Subheading", "pe-h3");
  if (b.type === "list") body = `<ul class="pe-ul">${(b.items || []).map((v, r) => `<li>${ip(v, R("item", r), "One point")}<button class="ic" data-pe="rrm" ${R("", r)} title="Remove">×</button></li>`).join("")}</ul><button class="b-ghost b-sm" data-pe="radd" ${P("")}>+ Add a point</button>`;
  if (b.type === "menu") body = `${b.intro ? ta(b.intro, P("intro"), "Intro (optional)", "pe-p", 1) : ""}<div class="pe-menu">${(b.rows || []).map((r, ri, all) => `<div class="pe-mi">
      <div class="pe-mr">${ip(r.name, R("name", ri), "Treatment name", "pe-mn")}${ip(r.time, R("time", ri), "Time (optional)", "pe-mt")}<i></i>${ip(r.price, R("price", ri), "$0", "pe-mp")}
        <span class="pe-rt"><button class="ic" data-pe="rmv" ${R("", ri, ' data-mv="-1"')} title="Move up"${ri ? "" : " disabled"}>↑</button><button class="ic" data-pe="rmv" ${R("", ri, ' data-mv="1"')} title="Move down"${ri < all.length - 1 ? "" : " disabled"}>↓</button><button class="ic" data-pe="rrm" ${R("", ri)} title="Remove">×</button></span></div>
      ${ta(r.desc, R("desc", ri), "Description, shown when they tap it (optional)", "pe-md", 1)}</div>`).join("")}</div>
    <button class="b-ghost b-sm" data-pe="radd" ${P("")}>+ Add a treatment</button>`;
  if (b.type === "table") { const nc = (b.head || []).length;
    body = `<div class="xtbl" style="--n:${nc}"><div class="xrow xh">${(b.head || []).map((h, c) => ip(h, P("head", ` data-c="${c}"`), b.style === "compare" && c === 0 ? "(row names)" : "Column name")).join("")}<span></span></div>
      ${(b.rows || []).map((row, ri) => `<div class="xrow">${(b.head || []).map((_, c) => `<textarea rows="1" ${R("cell", ri, ` data-c="${c}"`)}>${esc(row[c] || "")}</textarea>`).join("")}<button class="ic" data-pe="rrm" ${R("", ri)} title="Remove row">×</button></div>`).join("")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-ghost b-sm" data-pe="radd" ${P("")}>+ Add a row</button><button class="b-ghost b-sm" data-pe="cadd" ${P("")}>+ Add a column</button>${nc > 1 ? `<button class="b-ghost b-sm" data-pe="crm" ${P("")}>Remove last column</button>` : ""}
      <label class="chk" style="margin:0"><input type="checkbox" ${P("style")}${b.style === "compare" ? " checked" : ""}> Show in the side box (packages / comparison)</label></div>` }
  if (b.type === "photos") body = `<div class="xba">${(b.imgs || []).map((m, r) => `<div><img src="${src(m.src)}" alt="">${ip(m.alt, R("alt", r), "Caption (optional)")}<button class="b-ghost b-sm" data-pe="rrm" ${R("", r)}>Remove</button></div>`).join("")}</div>
    <button class="b-sec b-sm" data-pe="addimg" ${P("")}>+ Add a photo</button><div class="xpick" data-pk="${di}-${bi}"></div>`;
  if (b.type === "note") body = `<div class="pe-note">${ip(b.title, P("title"), "Important", "pe-nt")}${ta(b.text, P("text"), "What they need to know", "pe-p", 2)}</div>`;
  return `<div class="pe-blk pe-${b.type}">${tools}${body}</div>`;
}
const peFacts = x => `<div class="pe-d open pe-facts"><div class="pe-h"><span class="mono" style="flex:1">Quick facts box · top of the page</span><button class="ic" data-pe="factsdel" title="Remove the box">×</button></div><div class="pe-b">
  ${(x.rows || []).map((r, ri) => `<div class="prow" style="grid-template-columns:minmax(120px,200px) 1fr auto">${ip(r.k, `data-fk="k" data-r="${ri}"`, "Label")}${ip(r.v, `data-fk="v" data-r="${ri}"`, "What to say")}<button class="ic" data-pe="factrm" data-r="${ri}" title="Remove">×</button></div>`).join("")}
  <button class="b-ghost b-sm" data-pe="factadd">+ Add a fact</button></div></div>`;
const peRecs = d => { const L = withRecs(d)[curX] || [], P = h => (CAT || []).find(p => p.h === h); if (!CAT) loadCat();
  return `<div class="pgroup" style="margin-top:22px"><span class="mono">Recommended products</span><p class="note" style="margin:0 0 6px">Shown at the bottom of this page under “Keep the results at home”. Pick up to 4 from your shop, in the order you want them.</p>
    <div class="xord">${L.map((h, i) => { const p = P(h); return `<div>${p && p.img ? `<img src="${esc(p.img)}&width=80" alt="" style="width:36px;height:36px;object-fit:contain;border-radius:8px;background:#f5eee4">` : ""}<span class="xo-t">${esc(p ? p.t : h)}${p ? ` <small>${esc(p.v)}</small>` : CAT ? " <small>no longer in your shop</small>" : ""}</span>
      <span class="xsec-b"><button class="ic" data-ra="up" data-ri="${i}" title="Move up"${i ? "" : " disabled"}>↑</button><button class="ic" data-ra="dn" data-ri="${i}" title="Move down"${i < L.length - 1 ? "" : " disabled"}>↓</button><button class="ic" data-ra="rm" data-ri="${i}" title="Remove">×</button></span></div>` }).join("")}</div>
    ${L.length < 4 ? (CAT ? `<label class="f" style="margin:6px 0 0"><span>Add a product</span><select data-radd><option value="">Choose a product…</option>${CAT.filter(p => !L.includes(p.h)).sort((x, y) => (x.v + x.t).localeCompare(y.v + y.t)).map(p => `<option value="${esc(p.h)}">${esc(p.v ? p.v + " · " : "")}${esc(p.t)}</option>`).join("")}</select></label>` : '<p class="note">Loading your products…</p>') : ""}</div>` };
/* read the page as visitors see it now (her wording, prices and photos) into cards, the first time she opens it here */
const STUDIO_SITE = () => { try { return SITE_COPY } catch (e) { return "" } };
function peLoad(slug) {
  PE_BUSY[slug] = "busy";
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-3000px;top:0;width:1200px;height:900px;border:0";
  f.src = (STUDIO_SITE() || "../") + "treatment.html?p=" + encodeURIComponent(slug) + (STUDIO_SITE() ? "" : "&preview=draft");
  let tries = 0; const done = drops => { f.remove(); if (!drops) { PE_BUSY[slug] = "fail" } else { PE_CACHE[slug] = drops.map((x, i) => ({ id: uid("d"), ...x })); if (PE_CACHE[slug][0]) peOpen.add(PE_CACHE[slug][0].id); delete PE_BUSY[slug] } if (route() === "txpages" && curX === slug) go() };
  f.onload = () => { const look = () => { let w; try { w = f.contentWindow } catch (e) {} if (w && w.SUB_ALL && w.document.querySelector(".art .body")) return done(w.SUB_ALL()); if (++tries > 60) return done(null); setTimeout(look, 150) }; look() };
  document.body.appendChild(f);
}
/* save: the first change on a page stores its cards; the older Studio sections it replaces (all but quick facts) are dropped */
const peSave = (fn, rerender = true) => txSave(T => { if (!T.drops) { T.drops = clone(PE_CACHE[curX] || []); T.sections = (T.sections || []).filter(x => x.type === "facts"); delete T.order; delete T.hide; delete T.conv } fn(T.drops, T) }, rerender);
const txSave = (fn, rerender = true) => { const c = Store.draft(); c.tx = withTx(c); const T = c.tx[curX] = clone(c.tx[curX] || {}); T.sections = T.sections || []; fn(T); Store.save(c); if (rerender) go() };
document.addEventListener("click", e => {
  if (route() !== "txpages" || e.target.closest("#sheet")) return;
  const xt = e.target.closest("[data-xt]"); if (xt) { curX = xt.dataset.xt; return go() }
  const t = e.target.closest("[data-pe]"); if (!t) return; e.preventDefault();
  const a = t.dataset.pe, di = +t.dataset.d, bi = +t.dataset.b, r = +t.dataset.r, mv = +t.dataset.mv;
  if (a === "retry") { delete PE_BUSY[curX]; return go() }
  if (a === "tog") { const D2 = (withTx(Store.draft())[curX] || {}).drops || PE_CACHE[curX], id = D2[di].id; peOpen.has(id) ? peOpen.delete(id) : peOpen.add(id); return go() }
  if (a === "addimg") { const box = document.querySelector(`.xpick[data-pk="${di}-${bi}"]`); return inlinePicker(box, "", s => peSave(L => { L[di].blocks[bi].imgs.push({ src: s, alt: "" }) })) }
  if (a === "addfacts") return txSave(T => { T.sections.push({ id: uid("x"), ...txNew("facts") }) });
  if (a === "factsdel") { if (!confirm("Remove the quick facts box?")) return; return txSave(T => { T.sections = T.sections.filter(x => x.type !== "facts") }) }
  if (a === "factadd") return txSave(T => { T.sections.find(x => x.type === "facts").rows.push({ k: "", v: "" }) });
  if (a === "factrm") return txSave(T => { T.sections.find(x => x.type === "facts").rows.splice(r, 1) });
  peSave(L => {
    const swap = (arr, i, j) => { if (j >= 0 && j < arr.length) [arr[i], arr[j]] = [arr[j], arr[i]] };
    if (a === "adddrop") { const x = { id: uid("d"), title: "", open: false, blocks: [{ type: "text", text: "" }] }; L.push(x); peOpen.add(x.id) }
    if (a === "dup" || a === "dmv") swap(L, di, di + mv);
    if (a === "hide") L[di].hidden = !L[di].hidden;
    if (a === "del") { if (!confirm(`Delete the “${L[di].title || "untitled"}” dropdown and everything in it?`)) return; L.splice(di, 1) }
    if (a === "addb") { L[di].blocks = L[di].blocks || []; L[di].blocks.push(bkNew(t.dataset.k)) }
    const b = L[di] && L[di].blocks && L[di].blocks[bi];
    if (a === "bmv") swap(L[di].blocks, bi, bi + mv);
    if (a === "bdel") { if (!confirm(`Remove this ${(BK[b.type] || "block").toLowerCase()}?`)) return; L[di].blocks.splice(bi, 1) }
    if (a === "radd") { if (b.type === "list") b.items.push(""); else if (b.type === "menu") b.rows.push({ name: "", time: "", price: "", desc: "" }); else if (b.type === "table") b.rows.push(b.head.map(() => "")) }
    if (a === "rrm") (b.type === "list" ? b.items : b.type === "photos" ? b.imgs : b.rows).splice(r, 1);
    if (a === "rmv") swap(b.rows, r, r + mv);
    if (a === "cadd") { b.head.push(""); b.rows.forEach(row => row.push("")) }
    if (a === "crm") { b.head.pop(); b.rows.forEach(row => row.length = b.head.length) }
  });
});
document.addEventListener("input", e => { const el = e.target; if (route() !== "txpages" || el.tagName !== "TEXTAREA" || !el.closest(".pe,.pe-facts")) return; el.rows = rowsFor(el.value, el.classList.contains("pe-md") ? 1 : 2) });
document.addEventListener("change", e => {
  const el = e.target; if (route() !== "txpages" || el.closest("#sheet")) return;
  if (el.dataset.fk !== undefined) return txSave(T => { T.sections.find(x => x.type === "facts").rows[+el.dataset.r][el.dataset.fk] = el.value.trim() }, false);
  if (el.dataset.d === undefined || !el.dataset.f) return;
  const di = +el.dataset.d, bi = el.dataset.b, f = el.dataset.f, r = +el.dataset.r, c = +el.dataset.c, v = el.type === "checkbox" ? el.checked : el.tagName === "TEXTAREA" ? el.value.replace(/[ \t]+$/gm, "").trim() : el.value.trim();
  peSave(L => { const x = L[di];
    if (bi === undefined) { x[f] = v; return }
    const b = x.blocks[+bi];
    if (f === "style") b.style = v ? "compare" : "";
    else if (f === "cell") b.rows[r][c] = v; else if (f === "head") b.head[c] = v;
    else if (el.dataset.r !== undefined) { if (b.type === "list") b.items[r] = v; else if (b.type === "photos") b.imgs[r].alt = v; else b.rows[r][f] = v }
    else b[f] = v }, f === "style" || f === "open");
  toast("Saved. Publish to put it live.", 1400);
});
/* side box prices and the packages table, edited from the Prices screen */
const spSave = (slug, fn, rerender = true) => { const c = Store.draft(); c.tx = withTx(c); const T = c.tx[slug] = clone(c.tx[slug] || {}); T.sections = T.sections || []; fn(T); Store.save(c); if (rerender) go() };
document.addEventListener("click", e => {
  const g = e.target.closest("[data-goprice]"); if (g) { e.preventDefault(); if (g.dataset.gotx) { curX = g.dataset.goprice; location.hash = "txpages" } else { curT = g.dataset.goprice; location.hash = "prices" } return }
  const t = e.target.closest("[data-sp]"); if (!t || route() !== "prices") return; const a = t.dataset;
  if (a.sp === "add") { spSave(curT, T => { (T.price = T.price || []).push({ item: "", price: "" }) }); const ins = $$('[data-spi][data-spf="item"]'); if (ins.length) ins[ins.length - 1].focus(); return }
  if (a.sp === "rm") return spSave(curT, T => { T.price.splice(+a.spr, 1); if (!T.price.length) delete T.price });
  if (a.sp === "pk") { spSave(curT, T => { const pk = { id: uid("d"), title: "Packages", open: false, blocks: [{ type: "table", style: "compare", title: "Packages", intro: "", head: ["", "Option 1", "Option 2", "Option 3"], rows: [["Price", "", "", ""], ["Visits", "", "", ""]] }] };
    if (T.drops || PE_CACHE[curT]) { if (!T.drops) { T.drops = clone(PE_CACHE[curT]); T.sections = T.sections.filter(x => x.type === "facts"); delete T.order; delete T.hide; delete T.conv } if (!T.drops.some(x => (x.blocks || []).some(b => b.type === "table" && b.style === "compare"))) { T.drops.push(pk); peOpen.add(pk.id) } }
    else if (!T.sections.some(x => x.type === "table" && x.style === "compare")) T.sections.push({ id: uid("x"), ...txNew("compare") }) }, false); curX = curT; location.hash = "txpages" }
});
document.addEventListener("change", e => { const el = e.target; if (route() !== "prices" || el.dataset.spi === undefined) return; spSave(curT, T => { T.price[+el.dataset.spi][el.dataset.spf] = el.value.trim() }, false) });
document.addEventListener("click", e => { const t = e.target.closest("[data-ra]"); if (!t || route() !== "txpages") return; const i = +t.dataset.ri, a = t.dataset.ra;
  recSave(L => { if (a === "rm") L.splice(i, 1); else { const j = i + (a === "up" ? -1 : 1); [L[i], L[j]] = [L[j], L[i]] } }) });
document.addEventListener("change", e => { const el = e.target; if (route() !== "txpages" || el.dataset.radd === undefined || !el.value) return; recSave(L => { if (L.length < 4 && !L.includes(el.value)) L.push(el.value) }) });
/* ---------- Offers: packages, memberships, gift cards. Each page fills itself from these lists ---------- */
const OF = {
  packages: { name: "Packages", one: "package", page: "packages.html", nm: x => x.name, pr: x => x.price,
    f: [["name", "Name", "e.g. Genesis Glow"], ["price", "Price", "e.g. $1,200"], ["desc", "Description (shown on the card; empty = “Built around …”)", "", "area"], ["link", "Buy link (Vagaro, optional)", "https://www.vagaro.com/…"]],
    blank: () => ({ id: uid("pk"), name: "", price: "", treatments: [], desc: "", image: "", link: "" }) },
  memberships: { name: "Memberships", one: "membership", page: "memberships.html", nm: x => x.name, pr: x => [x.price, x.per].filter(Boolean).join(" "),
    f: [["name", "Name", "e.g. Signature Skin Membership"], ["label", "Small line above the name", "e.g. Most popular · 12 months"], ["price", "Price", "e.g. $295"], ["per", "Per", "e.g. per month"], ["setup", "Setup fee line (optional)", "e.g. One time setup fee $199"], ["includes", "What's included (one per line)", "", "lines"], ["desc", "Description (optional)", "", "area"], ["link", "Join link (Vagaro, optional)", "https://www.vagaro.com/…"]],
    blank: () => ({ id: uid("mb"), name: "", label: "Membership", price: "", per: "per month", setup: "", includes: [], desc: "", link: "" }) },
  gifts: { name: "Gift cards", one: "gift card", page: "gift-cards.html", nm: x => x.give ? x.give + " gift card" : "New gift card", pr: x => x.value && x.value !== x.give ? x.value + " value" : "",
    f: [["give", "They pay", "e.g. $100"], ["value", "They receive (value)", "e.g. $125"], ["note", "Small note (optional)", "e.g. Valid on all treatments"], ["link", "Buy link", "https://www.vagaro.com/…"]],
    blank: () => ({ id: uid("gc"), give: "", value: "", note: "", link: ((D.offers || {}).gifts || [{}])[0].link || "" }) }
};
let ofTab = "packages", ofOpen = null; /* which card is open (kept out of her content) */
const ofList = (d, k) => clone((d.offers && d.offers[k]) || (D.offers || {})[k] || []);
const ofSave = (k, fn, rerender = true) => { const c = Store.draft(); const L = ofList(c, k); fn(L); c.offers = { ...(c.offers || {}), [k]: L }; Store.save(c); if (rerender) go() };
const txPhotos = () => D.treatments.filter(t => (D.images || {})["tx:" + t.slug]).map(t => [t.slug, t.name, D.images["tx:" + t.slug].src]);
V.offers = () => {
  const d = Store.draft(), O = OF[ofTab], L = ofList(d, ofTab), allTx = D.treatments.filter(t => t.slug !== "injectables");
  const fld = (x, i, [k, lab, ph, kind]) => { const v = kind === "lines" ? (x[k] || []).join("\n") : x[k] || "";
    return `<label class="f"><span>${esc(lab)}</span>${kind ? `<textarea rows="${kind === "lines" ? 5 : 3}" data-of="${i}" data-ok="${k}" data-kind="${kind}" placeholder="${esc(ph)}">${esc(v)}</textarea>` : `<input value="${esc(v)}" data-of="${i}" data-ok="${k}" placeholder="${esc(ph)}">`}</label>` };
  const extra = (x, i) => ofTab !== "packages" ? "" : `<div class="f"><span>Treatments it's built around (its photo comes from the first one)</span>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${(x.treatments || []).map((s, ti) => `<span class="chip">${esc(tName(s))} <button class="ic" data-ofa="rmt" data-of="${i}" data-ti="${ti}" title="Remove" style="width:20px;height:20px">×</button></span>`).join("")}
    <select data-ofadd="${i}"><option value="">+ Add a treatment</option>${allTx.filter(t => !(x.treatments || []).includes(t.slug)).map(t => `<option value="${esc(t.slug)}">${esc(t.name)}</option>`).join("")}</select></div></div>`;
  return `<section class="card"><div class="card-h"><h2>Offers</h2><a class="b-ghost b-sm" href="${esc(siteUrl(O.page))}" target="_blank" rel="noopener">View page ↗</a>
      <p>Each list fills its page on the website. Add, change, reorder or hide, then Publish.</p></div>
    <div class="seg" style="margin-bottom:16px">${Object.entries(OF).map(([k, o]) => `<button data-oftab="${k}" class="${k === ofTab ? "on" : ""}">${o.name} <small>${ofList(d, k).filter(x => !x.hidden).length}</small></button>`).join("")}</div>
    <div class="ofl">${L.map((x, i) => `<details class="ofi${x.hidden ? " off" : ""}"${x.id === ofOpen ? " open" : ""}><summary><b>${esc(O.nm(x) || "Untitled " + O.one)}</b><span class="price">${esc(O.pr(x) || "")}</span>${x.hidden ? '<span class="chip warn">Hidden</span>' : ""}
        <span class="acts"><button class="ic" data-ofa="up" data-of="${i}" title="Move up"${i ? "" : " disabled"}>↑</button><button class="ic" data-ofa="dn" data-of="${i}" title="Move down"${i < L.length - 1 ? "" : " disabled"}>↓</button><button class="b-ghost b-sm" data-ofa="hide" data-of="${i}">${x.hidden ? "Show" : "Hide"}</button></span></summary>
      <div class="ofb">${O.f.map(f => fld(x, i, f)).join("")}${extra(x, i)}<div style="display:flex;gap:8px"><button class="b-ghost b-sm" data-ofa="dup" data-of="${i}">Duplicate</button><button class="b-ghost b-sm b-bad" data-ofa="del" data-of="${i}">Delete</button></div></div></details>`).join("") || `<div class="empty">No ${O.name.toLowerCase()} yet.</div>`}</div>
    <button class="b-pri b-sm" data-ofa="add" style="margin-top:14px">+ Add a ${O.one}</button></section>`;
};
const siteUrl = p => { try { if (typeof SITE_COPY === "string") return "https://sublimemedispa.com/pages/" + p.replace(/\.html$/, "") } catch (e) {} return "../" + p };
document.addEventListener("click", e => { if (route() !== "offers") return;
  const tb = e.target.closest("[data-oftab]"); if (tb) { ofTab = tb.dataset.oftab; return go() }
  const b = e.target.closest("[data-ofa]"); if (!b) return; e.preventDefault(); const a = b.dataset.ofa, i = +b.dataset.of, O = OF[ofTab];
  if (a === "add") { const n = O.blank(); ofOpen = n.id; return ofSave(ofTab, L => L.push(n)) }
  if (a !== "hide" && a !== "up" && a !== "dn") ofOpen = null;
  ofSave(ofTab, L => {
    if (a === "up" || a === "dn") { const j = i + (a === "up" ? -1 : 1); if (j >= 0 && j < L.length) [L[i], L[j]] = [L[j], L[i]] }
    if (a === "hide") L[i].hidden = !L[i].hidden;
    if (a === "dup") { const n = { ...clone(L[i]), id: uid(ofTab.slice(0, 2)) }; ofOpen = n.id; L.splice(i + 1, 0, n) }
    if (a === "del") { if (confirm(`Delete “${O.nm(L[i]) || "this " + O.one}”?`)) L.splice(i, 1) }
    if (a === "rmt") { L[i].treatments.splice(+b.dataset.ti, 1); ofOpen = L[i].id } });
});
document.addEventListener("change", e => { if (route() !== "offers") return;
  const s = e.target.closest("[data-ofadd]"); if (s) { if (!s.value) return; const i = +s.dataset.ofadd, v = s.value; return ofSave(ofTab, L => { L[i].treatments = [...(L[i].treatments || []), v]; ofOpen = L[i].id }) }
  const el = e.target.closest("[data-ok]"); if (!el) return; const i = +el.dataset.of, k = el.dataset.ok;
  const v = el.dataset.kind === "lines" ? el.value.split("\n").map(t => t.trim()).filter(Boolean) : el.dataset.kind === "area" ? el.value.trim() : el.value.trim();
  ofSave(ofTab, L => { L[i][k] = v }, false); toast("Saved. Publish to put it live.", 1600);
});

/* ---------- Treatments menu: order, hide, and treatments she adds ---------- */
const GROUPS = ["Laser & light", "Skin care", "More"];
const mnRows = d => { const M = d.menu || {}, hide = new Set(M.hide || []), ord = M.order || [], nt = (d.newTx || []);
  const all = [...D.treatments.map(t => ({ ...t, old: true })), ...nt.map(t => ({ ...t, group: GROUPS.includes(t.group) ? t.group : "Skin care" }))];
  return GROUPS.map(g => [g, all.filter(t => t.group === g).map((t, i) => ({ ...t, i, off: hide.has(t.slug) })).sort((a, b) => ((ord.indexOf(a.slug) + 1 || 999) - (ord.indexOf(b.slug) + 1 || 999)) || a.i - b.i)]) };
const mnSave = fn => { const c = Store.draft(); c.menu = clone(c.menu || {}); c.newTx = clone(c.newTx || []); fn(c); Store.save(c); go() };
V.menu = () => {
  const d = Store.draft();
  return `<section class="card"><div class="card-h"><h2>Treatments menu</h2><button class="b-pri b-sm" data-mn="new">+ Add a treatment</button>
      <p>The order here is the order in the website menu, the Treatments page and search. Hide a treatment to take it out of the menu. A treatment you add gets its own page; build it in Treatment pages.</p></div>
    ${mnRows(d).map(([g, l]) => `<h3 class="mono" style="margin:18px 0 8px;color:var(--gold-d)">${esc(g)}</h3><div class="items">${l.map((t, i) => `<div class="item np${t.off ? " off" : ""}"><span class="tx"><b>${esc(t.name)}</b><small>${t.old ? "" : "Added in Studio"}${t.off ? (t.old ? "" : " · ") + "Hidden from the menu" : ""}</small></span>
      <span class="acts"><button class="ic" data-mn="up" data-s="${esc(t.slug)}" data-g="${esc(g)}"${i ? "" : " disabled"} title="Move up">↑</button><button class="ic" data-mn="dn" data-s="${esc(t.slug)}" data-g="${esc(g)}"${i < l.length - 1 ? "" : " disabled"} title="Move down">↓</button>
      ${t.slug === "injectables" || t.slug === "sugared" ? "" : `<a class="b-ghost b-sm" href="#txpages" data-mn="build" data-s="${esc(t.slug)}">Page</a>`}${t.old ? "" : `<button class="b-ghost b-sm" data-mn="edit" data-s="${esc(t.slug)}">Edit</button>`}<button class="b-ghost b-sm" data-mn="hide" data-s="${esc(t.slug)}">${t.off ? "Show" : "Hide"}</button></span></div>`).join("") || '<div class="empty">None.</div>'}</div>`).join("")}</section>`;
};
const slugify = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
function editNewTx(slug) {
  const d = Store.draft(), isNew = !slug, x = isNew ? { name: "", group: "Skin care", intro: "", image: "" } : clone((d.newTx || []).find(t => t.slug === slug));
  sheet(isNew ? "Add a treatment" : "Edit treatment", `
    <label class="f"><span>Name</span><input data-k="name" value="${esc(x.name)}" maxlength="50" placeholder="e.g. HydraFacial"></label>
    <label class="f"><span>Menu group</span><select data-k="group">${GROUPS.map(g => `<option${g === x.group ? " selected" : ""}>${esc(g)}</option>`).join("")}</select></label>
    <label class="f"><span>Intro (one or two sentences, shown at the top of its page and on the Treatments page)</span><textarea data-k="intro" maxlength="400">${esc(x.intro)}</textarea></label>
    <label class="f"><span>Photo (you can change it later with Edit on page)</span><select data-k="image"><option value="">Plain cream photo</option>${txPhotos().map(([s, n, src]) => `<option value="${esc(s)}"${s === x.image ? " selected" : ""}>Same photo as ${esc(n)}</option>`).join("")}</select></label>
    ${isNew ? `<small class="note">Its address will be sublimemedispa.com/pages/<b id="nh">…</b></small>` : ""}`,
    `${isNew ? "" : `<button class="b-ghost b-bad" id="del">Delete</button>`}<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="ok">${isNew ? "Add treatment" : "Done"}</button>`);
  const nh = () => { const h = $("#nh"); if (h) h.textContent = slugify(x.name) || "…" }; nh();
  $("#shIn").oninput = e => { const k = e.target.dataset.k; if (!k) return; x[k] = e.target.value; nh() };
  $("#shIn").onchange = $("#shIn").oninput;
  $("#ok").onclick = async () => {
    x.name = x.name.trim(); if (!x.name) return toast("Give the treatment a name.");
    if (!isNew) { mnSave(c => { const i = c.newTx.findIndex(t => t.slug === slug); c.newTx[i] = { ...c.newTx[i], ...x } }); closeSheet(); return toast("Saved. Publish to put it live.") }
    let h = slugify(x.name); if (!h) return toast("Use letters or numbers in the name.");
    const taken = new Set([...D.treatments.map(t => t.slug.split("/").pop()), ...(Store.draft().newTx || []).map(t => t.handle), "studio", "treatment", "treatments", "about", "book", "contact", "concerns", "journal", "memberships", "packages", "promotions", "gift-cards", "shipping", "privacy", "terms", "thanks", "post"]);
    if (taken.has(h)) return toast("A page with that name already exists. Try a slightly different name.");
    const btn = $("#ok"); btn.disabled = true; btn.textContent = "Creating its page…";
    try { if (window.StudioPages) { const pg = await StudioPages.create({ title: x.name, handle: h }); if (pg && pg.handle) h = pg.handle } }
    catch (e) { btn.disabled = false; btn.textContent = "Add treatment"; return toast("Couldn't create the page: " + e.message, 6000) }
    const t = { slug: "new/" + h, handle: h, ...x };
    mnSave(c => { c.newTx.push(t) }); closeSheet(); curX = t.slug; location.hash = "txpages";
    toast("Added. Build its page here, then Publish to put it in the menu.", 5000);
  };
  if (!isNew) $("#del").onclick = () => { if (!confirm(`Delete “${x.name}”? Its page comes off the website when you publish.`)) return; mnSave(c => { c.newTx = c.newTx.filter(t => t.slug !== slug) }); closeSheet(); toast("Removed. Publish to take it down.") };
}
document.addEventListener("click", e => { if (route() !== "menu") return; const b = e.target.closest("[data-mn]"); if (!b) return; const a = b.dataset.mn, s = b.dataset.s;
  if (a === "new") return editNewTx();
  if (a === "edit") return editNewTx(s);
  if (a === "build") { curX = s; return }
  e.preventDefault();
  if (a === "hide") return mnSave(c => { const h = new Set(c.menu.hide || []); h.has(s) ? h.delete(s) : h.add(s); c.menu.hide = [...h] });
  if (a === "up" || a === "dn") return mnSave(c => { const rows = mnRows(c); const l = rows.find(([g]) => g === b.dataset.g)[1].map(t => t.slug), i = l.indexOf(s), j = i + (a === "up" ? -1 : 1);
    if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; c.menu.order = rows.flatMap(([g, r]) => g === b.dataset.g ? l : r.map(t => t.slug)) });
});

/* ---------- Images ---------- */
let imgF = "all";
V.images = () => {
  const d = Store.draft(), L = Store.live(), all = Object.entries(d.images).filter(([k]) => D.images[k] || !/^tx:/.test(k));
  const list = all.filter(([k]) => imgF === "all" || (imgF === "tx" ? k.startsWith("tx:") : k.startsWith("page:")));
  const mine = Store.media();
  return `<section class="card"><div class="card-h"><h2>Photos on your website</h2><div class="seg" id="imgSeg">${[["all", "All"], ["page", "Page headers"], ["tx", "Treatments"]].map(([k, l]) => `<button data-f="${k}" class="${imgF === k ? "on" : ""}">${l}</button>`).join("")}</div><p>Tap a photo to replace it. Banner photos are changed in Banners.</p></div>
    <div class="imgs">${list.map(([k, v]) => `<button class="slot" data-slot="${esc(k)}"><img loading="lazy" src="${src(v.src)}" alt=""><span><b>${esc(v.label)}</b><small>${esc(v.where)}</small></span>${JSON.stringify(v) !== JSON.stringify(L.images[k]) ? '<span class="chip edit">Changed</span>' : JSON.stringify(v) !== JSON.stringify(D.images[k]) ? '<span class="chip plain">Your photo</span>' : ""}</button>`).join("")}</div></section>
  ${(() => { const years = [...new Set(mine.map(m => YR(m).year).filter(Boolean))].sort((a, b) => /^\d+$/.test(a) && /^\d+$/.test(b) ? b - a : a.localeCompare(b)), shown = mine.filter(m => upYear === "all" || (upYear === "none" ? !YR(m).year : YR(m).year === upYear)), loose = mine.some(m => !YR(m).year);
    const tabs = [["all", `All · ${mine.length}`], ...years.map(y => [y, `${y} · ${mine.filter(m => YR(m).year === y).length}`]), ...(years.length && loose ? [["none", "Other"]] : [])];
    return `<section class="card"><div class="card-h"><h2>Your uploads</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-sec b-sm" data-act="upload">Upload images</button><button class="b-sec b-sm" data-act="upfolder"${UPF.busy ? " disabled" : ""}>Upload a folder</button></div>
    <p>${mine.length ? "Use them for any banner or photo. Each folder you upload gets its own tab (like Products or Machines), so you can find photos fast and delete a group you don't need." : "Upload your own clinic photos to use anywhere on the site."}</p>
    ${UPF.busy ? `<p><b id="upProg">${UPF.done} of ${UPF.total}</b>. Keep this page open.</p>` : UPF.failed.length ? `<p class="note">Didn't upload (try again, or the file may be damaged): ${UPF.failed.map(esc).join(", ")}</p>` : ""}
    ${years.length ? `<div class="seg" id="upSeg">${tabs.map(([k, l]) => `<button data-uy="${esc(k)}" class="${upYear === k ? "on" : ""}">${l}</button>`).join("")}</div>` : ""}
    ${mine.length ? `<input type="search" id="upFind" class="find" placeholder="Search your photos (for example: acne before after, serum, laser)" value="${esc(upQ)}" autocomplete="off">` : ""}
    ${mine.length && !UPF.busy ? (SEL ? `<div class="selbar"><b>${SEL.size} selected</b><button class="b-ghost b-sm" data-act="selall">${shown.every(m => SEL.has(m.id)) ? "Unselect all" : `Select all ${shown.length}`}</button><button class="b-sm b-del" data-act="seldel"${SEL.size ? "" : " disabled"}>Delete ${SEL.size || ""} selected</button><button class="b-ghost b-sm" data-act="seloff">Done</button></div>`
      : `<div class="selbar"><button class="b-sec b-sm" data-act="selon">Select photos to delete</button>${upYear !== "all" && upYear !== "none" ? `<button class="b-ghost b-sm" data-act="delyear" style="color:#b3261e">Delete all “${esc(upYear)}” photos</button>` : ""}</div>`) : ""}</div>
    ${shown.length ? (() => { const used = onSite(); return `<div class="pick${SEL ? " selecting" : ""}">${shown.map(m => SEL
      ? `<button class="upt${SEL.has(m.id) ? " on" : ""}" data-q="${esc(words(m.name))}" data-sel="${m.id}" aria-pressed="${SEL.has(m.id)}" title="${esc(YR(m).base)}"><img loading="lazy" src="${thumb(m.src)}" alt="${esc(YR(m).base)}"><span class="tick">✓</span>${used(m) ? '<span class="onsite">On website</span>' : ""}</button>`
      : `<div style="position:relative" data-q="${esc(words(m.name))}"><img loading="lazy" src="${thumb(m.src)}" alt="${esc(YR(m).base)}" title="${esc(YR(m).base)}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block">${used(m) ? '<span class="onsite">On website</span>' : ""}<button class="ic" data-rmm="${m.id}" style="position:absolute;top:4px;right:4px;background:#fff" aria-label="Delete upload">×</button><button class="ic" data-ren="${m.id}" style="position:absolute;top:4px;right:40px;background:#fff" aria-label="Rename" title="Rename">✎</button><small class="upn">${esc(YR(m).base)}</small></div>`).join("")}</div><p class="note nofind" hidden>No photos match. Try fewer words.</p>` })() : ""}</section>` })()}`;
};
function editImage(k) {
  const d = Store.draft(), v = clone(d.images[k]), orig = D.images[k] || { src: v.orig || v.src }; // photos named in Edit on page have no default entry
  sheet(v.label, `<img id="imPrev" src="${src(v.src)}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;background:var(--cell)">
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-pri b-sm" id="imUp">Upload new</button><button class="b-sec b-sm" id="imLib">Choose from library</button>${v.src !== orig.src ? '<button class="b-ghost b-sm" id="imReset">Use original</button>' : ""}</div>
    <div id="imBox" hidden></div><p class="note" style="margin:0">Used on: ${esc(v.where)}.</p>
    <label class="f"><span>Image description</span><input id="imAlt" value="${esc(v.alt)}" maxlength="120" placeholder="What's in the photo"></label>`,
    `<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="ok">Done</button>`);
  const setSrc = s => { v.src = s; $("#imPrev").src = src(s) };
  $("#imUp").onclick = async () => { const m = await upload(); if (m) setSrc(m.src) };
  $("#imLib").onclick = () => inlinePicker($("#imBox"), v.src, setSrc);
  const r = $("#imReset"); if (r) r.onclick = () => setSrc(orig.src);
  $("#ok").onclick = () => { v.alt = $("#imAlt").value; const c = Store.draft(); c.images[k] = v; Store.save(c); closeSheet(); go(); toast("Saved. Publish to put it live.") };
}

/* ---------- History ---------- */
V.history = () => {
  const h = Store.history(), ch = Store.changes();
  return `${ch.count ? `<section class="card"><div class="card-h"><h2>Not published yet</h2><button class="b-pri b-sm" id="pub2">Review & publish</button></div><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px">${ch.list.map(l => `<li>${esc(l)}</li>`).join("")}</ul></section>` : ""}
  <section class="card"><div class="card-h"><h2>Publish history</h2><p>Every time you publish, a copy is kept. Restore any version if something goes wrong.</p></div>
  <div class="hist">${h.map((r, i) => `<div class="hrow"><span class="v">v${r.version}</span><div><b style="font-weight:500">${i === 0 ? "Live now · " : ""}${esc(r.by)}</b> <small>· ${ago(r.at)}</small><br><small>${esc((r.summary || []).slice(0, 3).join(" · "))}${(r.summary || []).length > 3 ? ` · +${r.summary.length - 3} more` : ""}</small></div>${i ? `<button class="b-sec b-sm" data-restore="${i}">Restore</button>` : '<span class="chip live">Live</span>'}</div>`).join("") || `<div class="empty">Nothing published from Studio yet. The website is showing its original content.</div>`}
  ${h.length ? `<div class="hrow"><span class="v" style="color:var(--ink3)">v0</span><div><b style="font-weight:500">Original website content</b></div><button class="b-sec b-sm" data-restore="orig">Restore</button></div>` : ""}</div></section>`;
};

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-act],[data-edit],[data-up],[data-dn],[data-pedit],[data-pup],[data-pdn],[data-t],[data-add],[data-rm],[data-anew],[data-aadd],[data-adel],[data-arm],[data-slot],[data-f],[data-restore],[data-rmm],[data-uy],[data-sel],[data-ren],#pub2");
  if (!t || t.closest("#sheet")) return;
  const c = Store.draft(), a = t.dataset;
  if (a.act === "newSlide") { if (route() !== "banners") location.hash = "banners"; return setTimeout(() => editSlide(0, true), 30) }
  if (a.act === "newPromo") { if (route() !== "promotions") location.hash = "promotions"; return setTimeout(() => editPromo(0, true), 30) }
  if (a.act === "ppEdit") return editPromoPage();
  if (a.act === "upload") { const m = await upload(); if (m) { toast("Uploaded"); go() } return }
  if (a.act === "upfolder") return uploadFolder();
  if (a.act === "delyear") return deleteYear(upYear);
  if (a.act === "selon") { SEL = new Set(); return go() }
  if (a.ren) { const m = Store.media().find(x => x.id === a.ren); if (!m || !Store.renameMedia) return; const g = YR(m).year, nm = (prompt("Rename this photo. Use words you'd search for, like \"acne before after\":", YR(m).base) || "").replace(/·/g, "").trim().slice(0, 120); if (!nm || nm === YR(m).base) return; if (await Store.renameMedia(m.id, g ? `${g} · ${nm}` : nm)) { toast("Renamed."); go() } return }
  if (a.act === "seloff") { SEL = null; return go() }
  if (a.act === "selall") { const vis = new Set([...document.querySelectorAll("[data-sel]")].filter(b => !b.hidden).map(b => b.dataset.sel)), sh = Store.media().filter(m => vis.has(m.id)); if (sh.every(m => SEL.has(m.id))) sh.forEach(m => SEL.delete(m.id)); else sh.forEach(m => SEL.add(m.id)); return go() }
  if (a.act === "seldel") return deleteSome(Store.media().filter(m => SEL.has(m.id)), "selected");
  if (a.sel && SEL) { SEL.has(a.sel) ? SEL.delete(a.sel) : SEL.add(a.sel); const b = t; b.classList.toggle("on"); b.setAttribute("aria-pressed", SEL.has(a.sel)); const bar = $(".selbar b"); if (bar) bar.textContent = `${SEL.size} selected`; const d = $('[data-act="seldel"]'); if (d) { d.disabled = !SEL.size; d.textContent = `Delete ${SEL.size || ""} selected` } return }
  if (a.uy) { upYear = a.uy; if (SEL) SEL = new Set(); return go() }
  if (a.edit !== undefined) return editSlide(+a.edit);
  if (a.pedit !== undefined) return editPromo(+a.pedit);
  const mv = (arr, i, d) => { const [x] = arr.splice(i, 1); arr.splice(i + d, 0, x) };
  if (a.up !== undefined) { mv(c.slides, +a.up, -1); Store.save(c); return go() }
  if (a.dn !== undefined) { mv(c.slides, +a.dn, 1); Store.save(c); return go() }
  if (a.pup !== undefined) { mv(c.promotions, +a.pup, -1); Store.save(c); return go() }
  if (a.pdn !== undefined) { mv(c.promotions, +a.pdn, 1); Store.save(c); return go() }
  if (a.t) { curT = a.t; return go() }
  if (a.add !== undefined) { c.prices[curT][+a.add].push({ item: "", price: "" }); Store.save(c); go(); const ins = $$(`[data-g="${a.add}"][data-f="item"]`); ins[ins.length - 1].focus(); return }
  if (a.rm) { const [g, r] = a.rm.split(":").map(Number); c.prices[curT][g].splice(r, 1); Store.save(c); return go() }
  if (a.anew || a.aadd || a.adel || a.arm) { /* price lists added for sections that had none */
    const A = (c.priceAdds = withAdds(c)), T = (A[curT] = clone(A[curT] || {}));
    if (a.anew) T[a.anew] = [{ item: "Single treatment", price: "" }];
    if (a.aadd) T[a.aadd].push({ item: "", price: "" });
    if (a.adel) { if (!confirm(`Remove the ${a.adel} price list?`)) return; delete T[a.adel] }
    if (a.arm) T[a.arm].splice(+a.r, 1);
    if (!Object.keys(T).length && !(D.priceAdds || {})[curT]) delete A[curT]; // an emptied starting list stays {} so it doesn't come back
    Store.save(c); go(); const k = a.anew || a.aadd; if (k) { const ins = $$(`[data-ak="${CSS.escape(k)}"][data-f="${a.anew ? "price" : "item"}"]`); if (ins.length) ins[ins.length - 1].focus() } return
  }
  if (a.slot) return editImage(a.slot);
  if (a.f && t.closest("#imgSeg")) { imgF = a.f; return go() }
  if (a.rmm) { if (confirm("Delete this upload? Any photo slot still using it will show a broken image until you change it.")) { await Store.removeMedia(a.rmm); go() } return }
  if (t.id === "pub2") return publishFlow();
  if (a.restore !== undefined) {
    const content = a.restore === "orig" ? PICK(clone(D)) : clone(Store.history()[+a.restore].content);
    if (!confirm("Load this version? You can review it and then publish.")) return;
    Store.save(content); toast("Version loaded. Review, then Publish."); return go();
  }
});
document.addEventListener("change", e => { // price edits save on change (each keystroke would re-render)
  const el = e.target; if (el.closest("#sheet")) return;
  if (el.dataset.ak !== undefined) { const c = Store.draft(); c.priceAdds = withAdds(c); c.priceAdds[curT] = clone(c.priceAdds[curT]); c.priceAdds[curT][el.dataset.ak][+el.dataset.r][el.dataset.f] = el.value.trim(); Store.save(c); el.closest(".prow").classList.add("chg"); return }
  if (el.dataset.g === undefined) return;
  const c = Store.draft(); c.prices[curT][+el.dataset.g][+el.dataset.r][el.dataset.f] = el.value.trim(); Store.save(c);
  el.closest(".prow").classList.add("chg");
});
// drag to reorder banners (desktop)
let dragI = null;
document.addEventListener("dragstart", e => { const it = e.target.closest("#list .item"); if (!it) return; dragI = +it.dataset.i; it.classList.add("drag") });
document.addEventListener("dragover", e => { const it = e.target.closest("#list .item"); if (!it || dragI === null) return; e.preventDefault(); $$("#list .item").forEach(x => x.classList.toggle("over", x === it)) });
document.addEventListener("drop", e => { const it = e.target.closest("#list .item"); if (!it || dragI === null) return; e.preventDefault(); const to = +it.dataset.i, c = Store.draft(); const [x] = c.slides.splice(dragI, 1); c.slides.splice(to, 0, x); dragI = null; Store.save(c); go() });
document.addEventListener("dragend", () => { dragI = null; $$("#list .item").forEach(x => x.classList.remove("drag", "over")) });

/* ---------- router ---------- */
function go() {
  const r = route(); render.top();
  const v = V[r] || (window.Insights && Insights.views[r]) || (window.Shop && Shop.views[r]) || (window.Email && Email.views[r]);
  $("#view").innerHTML = v ? subnav(r) + v() : V.overview();
  if (window.Email && Email.after) Email.after(r);
  if (window.Insights && Insights.after) Insights.after(r);
  const uf = $("#upFind"); if (uf && upQ) findIn(uf.closest(".card"), upQ);
  document.title = ((NAV.find(n => n[0] === r) || [])[1] || "Home") + " · Studio";
}
addEventListener("hashchange", () => { scrollTo(0, 0); go() });
addEventListener("storage", e => { if (/^sublime\.(draft|published)$/.test(e.key)) go() });

/* ---------- start: Shopify admin already knows who she is, so Studio opens straight away ---------- */
let booted = false;
async function start() {
  $("#login").hidden = false; $("#app").hidden = true; lgMsg("");
  $("#lgNote").textContent = "Opening Studio…";
  try { K.user = { email: "", name: SP.name }; await loadAll() }
  catch (e) { $("#lgNote").textContent = ""; lgMsg("Studio couldn't open: " + (e.message || e) + " Close it and open it again from Apps."); return }
  $("#login").hidden = true; $("#app").hidden = false; booted = true; go();
}
const lgMsg = m => { const n = $("#lgErr"); n.textContent = m; n.hidden = !m };
async function openSite(path) { // the storefront can't be shown inside Shopify admin, so the preview opens in a new tab
  const w = window.open("about:blank", "_blank"); await flushDraft();
  const url = SP.store + (window.SU || (x => x))(path || "index.html").replace(/^(?!\/)/, "/");
  const u = url + (url.includes("?") ? "&" : "?") + "preview=draft";
  if (w) w.location = u; else window.open(u, "_blank");
}
/* ---------- Edit on page: a copy of the website inside Studio (studio-app/site/), with her unpublished changes.
   Hover any photo, click "Change photo", pick or upload one; it changes in place.
   Hover any text, click "Edit text", type over it, Save. Publish puts it live. ---------- */
const SITE_COPY = "site/w/";
const OP_PAGES = () => [["Home", "index.html"], ["About", "about.html"], ["Treatments", "treatments.html"], ["Promotions", "promotions.html"], ["Packages", "packages.html"],
  ["Memberships", "memberships.html"], ["Gift cards", "gift-cards.html"], ["Skin concerns", "concerns.html"], ["Journal", "journal.html"], ["Book", "book.html"], ["Contact", "contact.html"],
  ...(D.treatments || []).map(t => ["Treatment · " + t.name, "treatment.html?p=" + encodeURIComponent(t.slug)])];
// what the copy shows: her draft, with /assets/… paths pointed at the live theme
window.StudioPage = {
  content() { const c = Store.draft(), f = s => typeof s === "string" && /^\/assets\//.test(s) ? src(s) : s; for (const x of c.slides || []) x.img = f(x.img); for (const k in c.images || {}) if (c.images[k]) c.images[k].src = f(c.images[k].src); return c },
  pick(info) { opPick(info) },
  // banner text typed on the page: saved into the banner, same as Studio → Banners
  slide(info) { const c = Store.draft(), x = (c.slides || []).find(y => y.id === info.id); if (!x) return; x[info.field] = info.value; Store.save(c); toast("Banner updated. Publish to put it live.") },
  // wording she typed over on the page: texts[key] = { from: original words, to: her version (simple html), where }
  text(info) {
    const c = Store.draft(); c.texts = c.texts || {};
    if (info.to == null) delete c.texts[info.key];
    else c.texts[info.key] = { from: info.from, to: info.to, where: opLabel({ page: info.page }).where };
    Store.save(c); toast(info.to == null ? "Back to the original text." : "Saved. Publish to put it live.");
  }
};
let opPage = "index.html", opW = 1280;
V.page = () => {
  setTimeout(opBind, 0);
  return `<section class="card"><div class="card-h"><h2>Edit on page</h2><p>Your website with your unpublished changes. Hover over any photo and click <b>Change photo</b>, or <b>click any text</b> to type over it. Banner text you change here also changes in Banners. Prices and promotions have their own sections.</p></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
      <select id="opSel" style="min-width:260px">${OP_PAGES().map(([l, p]) => `<option value="${esc(p)}" ${p === opPage ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
      <div class="seg" id="opSeg"><button data-w="1280" class="${opW === 1280 ? "on" : ""}">Laptop</button><button data-w="390" class="${opW === 390 ? "on" : ""}">Phone</button></div>
    </div>
    <div class="frame" id="opFrame"></div></section>`;
};
function opBind() {
  const box = $("#opFrame"); if (!box) return;
  const draw = () => { const avail = box.clientWidth || 900, sc = Math.min(1, avail / opW), h = Math.max(480, innerHeight - 300);
    box.innerHTML = `<div style="width:${opW * sc}px;height:${h}px;overflow:hidden;border-radius:16px;border:1px solid var(--line, #e5e0d8);margin:0 auto"><iframe id="opIf" src="${SITE_COPY}${opPage}" style="width:${opW}px;height:${h / sc}px;border:0;transform:scale(${sc});transform-origin:0 0;background:#fff"></iframe></div>` };
  $("#opSel").onchange = e => { opPage = e.target.value; draw() };
  $("#opSeg").onclick = e => { const b = e.target.closest("[data-w]"); if (!b) return; opW = +b.dataset.w; $$("#opSeg button").forEach(x => x.classList.toggle("on", x === b)); draw() };
  draw();
}
function opLabel(info) {
  const pg = (OP_PAGES().find(([, p]) => p.split("?")[0].replace(".html", "") + (p.includes("?p=") ? ":" + decodeURIComponent(p.split("?p=")[1]) : "") === info.page) || [])[0] || info.page;
  return { label: (info.alt ? info.alt.slice(0, 40) : "Photo") + " · " + pg.replace(/^Treatment · /, ""), where: pg };
}
function opPick(info) {
  const d = Store.draft(), k = info.key, slide = /^slide:(.+)$/.exec(k), sl = slide && d.slides.find(x => x.id === slide[1]);
  const cur = sl ? { src: sl.img, alt: sl.alt } : (d.images[k] || {}), orig = slide ? null : (D.images[k] || (info.orig ? { src: info.orig } : null));
  const v = { src: cur.src || info.src, alt: cur.alt != null ? cur.alt : info.alt || "" };
  const L = opLabel(info);
  sheet(sl ? "Banner photo · " + stripStar(sl.title) : (d.images[k] && d.images[k].label) || L.label, `<img id="opPrev" src="${src(v.src) || info.shown}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;background:var(--cell)">
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b-pri b-sm" id="opUp">Upload new</button><button class="b-sec b-sm" id="opLib">Choose from library</button>${orig && d.images[k] ? '<button class="b-ghost b-sm" id="opReset">Use original</button>' : ""}</div>
    <div id="opBox" hidden></div>
    <label class="f"><span>Image description</span><input id="opAlt" value="${esc(v.alt)}" maxlength="120" placeholder="What's in the photo, for screen readers and Google"></label>`,
    `<span class="sp"></span><button class="b-sec" data-close>Cancel</button><button class="b-pri" id="opOk">Done</button>`);
  let reset = false;
  const setSrc = s => { v.src = s; reset = false; $("#opPrev").src = src(s) };
  $("#opUp").onclick = async () => { const m = await upload(); if (m) setSrc(m.src) };
  $("#opLib").onclick = () => inlinePicker($("#opBox"), v.src, setSrc);
  const r = $("#opReset"); if (r) r.onclick = () => { reset = true; v.src = orig.src; $("#opPrev").src = src(orig.src) || info.shown };
  $("#opOk").onclick = () => {
    v.alt = $("#opAlt").value; const c = Store.draft();
    if (sl) { const x = c.slides.find(y => y.id === sl.id); x.img = v.src; x.alt = v.alt }
    else if (reset && !D.images[k]) delete c.images[k];
    else c.images[k] = Object.assign({}, D.images[k] || L, c.images[k] || {}, { src: v.src, alt: v.alt });
    Store.save(c); closeSheet();
    const f = $("#opIf"); try { f.contentWindow.__studioSet(k, src(v.src) || info.shown, v.alt) } catch { f && f.contentWindow.location.reload() }
    toast("Changed. Publish to put it live.");
  };
}
NAV.splice(NAV.findIndex(n => n[0] === "images") + 1, 0, ["page", "Edit on page", "image"]);

const TX_PAGES = [{"handle": "injectables", "title": "Injectables"}, {"handle": "2d-skin-rejuvenation", "title": "2D Skin Rejuvenation"}, {"handle": "laser-genesis", "title": "Laser Genesis"}, {"handle": "laser-hair-removal", "title": "Laser Hair Removal"}, {"handle": "laser-vein-removal", "title": "Laser Vein Removal"}, {"handle": "limelight-ipl-photo-rejuvenation", "title": "LimeLight IPL"}, {"handle": "skin-rejuvenation", "title": "Skin Rejuvenation"}, {"handle": "afa-peels", "title": "AFA Peels"}, {"handle": "bela-md", "title": "BELA MD"}, {"handle": "celluma-light-therapy", "title": "Celluma Light Therapy"}, {"handle": "chemical-peels", "title": "Chemical Peels"}, {"handle": "cosmelan-peel-depigmenting-melasma-treatment", "title": "Cosmelan Peel"}, {"handle": "dermaplaning", "title": "Dermaplaning"}, {"handle": "facials", "title": "Facials"}, {"handle": "fire-ice-facial", "title": "Fire & Ice Facial"}, {"handle": "perfect-derma-peel", "title": "Perfect Derma Peel"}, {"handle": "skinpen-microneedling", "title": "SkinPen Microneedling"}, {"handle": "visia-skin-analysis", "title": "VISIA Skin Analysis"}];
/* ---------- Journal move: copies the 185 old posts into Shopify's own blog (handle: journal) ----------
   Runs once, from Studio (#journal). Each post keeps its title, address (handle), text, photo, date and Google description.
   Posts already in the blog are skipped, so it is safe to run again. Needs the app's read_content and write_content permissions. */
const JOURNAL_SRC = "journal-import.json"; // built by tools/build_theme.py from the rendered posts
const JR = { busy: false, log: [], done: 0, total: 0, blog: null, have: null, err: "", raw: "" };
const torontoISO = d => { // 10:00 am Ottawa time on that date (EDT from the 2nd Sunday of March to the 1st Sunday of November)
  const [y, m, day] = d.split("-").map(Number), sun = (mo, n) => { const f = new Date(Date.UTC(y, mo, 1)).getUTCDay(); return 1 + ((7 - f) % 7) + 7 * (n - 1) };
  const t = m * 100 + day, edt = t >= 300 + sun(2, 2) && t < 1100 + sun(10, 1);
  return `${d}T10:00:00${edt ? "-04:00" : "-05:00"}`;
};
async function jrCheck() {
  try {
    const d = await gql(`{ blogs(first: 1, query: "handle:journal") { nodes { id handle articles(first: 250) { nodes { handle } } } } }`);
    const b = d.blogs.nodes[0]; JR.blog = b ? b.id : null; JR.have = new Set(b ? b.articles.nodes.map(a => a.handle) : []); JR.err = "";
  } catch (e) { JR.raw = e.message; JR.err = /access|allow|scope|permission/i.test(e.message) ? "perm" : e.message }
}
async function jrRun() {
  if (JR.busy) return; JR.busy = true; JR.log = []; go();
  try {
    await jrCheck(); if (JR.err) throw new Error(JR.err === "perm" ? "Studio doesn't have permission to write blog posts yet." : JR.err);
    if (!JR.blog) JR.blog = ue((await gql(`mutation { blogCreate(blog: { title: "Journal", handle: "journal" }) { blog { id } userErrors { field message } } }`)).blogCreate).blog.id;
    const posts = await (await fetch(JOURNAL_SRC + "?v=" + Date.now())).json();
    const todo = posts.filter(p => !JR.have.has(p.handle)); JR.total = posts.length; JR.done = posts.length - todo.length;
    for (const p of todo) {
      const a = { blogId: JR.blog, title: p.title, handle: p.handle, body: p.body, summary: p.summary ? `<p>${esc(p.summary)}</p>` : null,
        author: { name: "Sublime MediSpa" }, isPublished: true, publishDate: p.date ? torontoISO(p.date) : null,
        metafields: p.summary ? [{ namespace: "global", key: "description_tag", type: "single_line_text_field", value: p.summary.slice(0, 320) }] : [] };
      if (p.image && window.SA) a.image = { url: SA + p.image, altText: p.title };
      try { ue((await gql(`mutation($a: ArticleCreateInput!) { articleCreate(article: $a) { article { id } userErrors { field message } } }`, { a })).articleCreate); JR.have.add(p.handle) }
      catch (e) { JR.log.push(`${p.title}: ${e.message}`) }
      JR.done++; if (route() === "journal") go();
      await new Promise(r => setTimeout(r, 250));
    }
    toast(JR.log.length ? `Done, with ${JR.log.length} to check.` : "All posts are in the Shopify blog.", 6000);
  } catch (e) { toast(e.message, 7000); JR.log.push(e.message) }
  JR.busy = false; go();
}
V.journal = () => {
  if (JR.have === null && !JR.err && !JR.busy) { jrCheck().then(() => route() === "journal" && go()); return `<section class="card"><div class="card-h"><h2>Journal</h2><p>Checking the Shopify blog…</p></div></section>` }
  const n = JR.have ? JR.have.size : 0, pct = JR.total ? Math.round(JR.done / JR.total * 100) : 0;
  return `<section class="card"><div class="card-h"><h2>Move the Journal to Shopify's blog</h2>
    <p>Copies all the journal posts into Shopify's own blog, with their titles, text, photos, dates and Google descriptions. Each post then has its own web address, so Google can show it. Posts dated in the future are scheduled and appear on their day. New posts are written in Shopify admin: Content › Blog posts.</p></div>
    ${JR.err === "perm" ? `<p class="note">Studio needs one more permission first (to read and write blog posts). Ask Ali to add it, then approve it when Shopify asks.</p><p class="note mono" style="font-size:11px">Shopify said: ${esc(JR.raw)}</p><button class="b-sec" id="jrRe">Check again</button>`
      : JR.err ? `<p class="note">${esc(JR.err)}</p><button class="b-sec" id="jrRe">Check again</button>`
      : `<p>${JR.blog ? `The blog has <b>${n}</b> post${n === 1 ? "" : "s"} so far.` : "There's no Journal blog in Shopify yet. It is created when you start."}</p>
    ${JR.busy ? `<p><b>${JR.done} of ${JR.total}</b> copied (${pct}%). Keep this page open.</p><div style="height:8px;border-radius:8px;background:var(--cell);overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:var(--green)"></i></div>`
      : `<button class="b-pri" id="jrGo">${n ? "Copy the remaining posts" : "Copy all posts"}</button>`}`}
    ${JR.log.length ? `<p class="note">To check:<br>${JR.log.map(esc).join("<br>")}</p>` : ""}</section>`;
};
document.addEventListener("click", e => { if (e.target.closest("#jrGo")) jrRun(); if (e.target.closest("#jrRe")) { JR.have = null; JR.err = ""; go() } });

/* ---------- Treatment pages: one Shopify page per treatment (/pages/cosmelan-peel-…) ----------
   Gives each treatment its own address, so Google can show the treatment page itself (the old /pages/treatment?p=…
   addresses all looked like one page to Google). The theme fills the page in from its handle; the page text stays empty.
   Pages that already exist are skipped, so it is safe to run again. TX_PAGES is written by tools/build_theme.py. */
const TP = { busy: false, have: null, err: "", log: [] };
/* "+ Add a treatment" (Treatments menu): its own page, /pages/<handle>, shown with the treatment template */
window.StudioPages = { async create(t) { return ue((await gql(`mutation($p: PageCreateInput!) { pageCreate(page: $p) { page { id handle } userErrors { field message } } }`, { p: { title: t.title, handle: t.handle, body: "", isPublished: true, templateSuffix: "treatment" } })).pageCreate).page } };
async function tpCheck() {
  try { TP.have = new Set((await gql(`{ pages(first: 250) { nodes { handle } } }`)).pages.nodes.map(p => p.handle)); TP.err = "" }
  catch (e) { TP.err = e.message }
}
async function tpRun() {
  if (TP.busy) return; TP.busy = true; TP.log = []; go();
  try {
    await tpCheck(); if (TP.err) throw new Error(TP.err);
    for (const t of TX_PAGES.filter(t => !TP.have.has(t.handle))) {
      try { ue((await gql(`mutation($p: PageCreateInput!) { pageCreate(page: $p) { page { id } userErrors { field message } } }`, { p: { title: t.title, handle: t.handle, body: "", isPublished: true } })).pageCreate); TP.have.add(t.handle) }
      catch (e) { TP.log.push(`${t.title}: ${e.message}`) }
      if (route() === "journal") go();
      await new Promise(r => setTimeout(r, 250));
    }
    toast(TP.log.length ? `Done, with ${TP.log.length} to check.` : "Every treatment has its own page.", 6000);
  } catch (e) { toast(e.message, 7000); TP.log.push(e.message) }
  TP.busy = false; go();
}
const tpCard = () => {
  if (TP.have === null && !TP.err && !TP.busy) { tpCheck().then(() => route() === "journal" && go()); return `<section class="card"><div class="card-h"><h2>Treatment pages</h2><p>Checking…</p></div></section>` }
  const n = TP.have ? TX_PAGES.filter(t => TP.have.has(t.handle)).length : 0, all = TX_PAGES.length;
  return `<section class="card"><div class="card-h"><h2>Treatment pages for Google</h2>
    <p>Gives each treatment its own web address (for example /pages/${esc(TX_PAGES.find(t => /cosmelan/.test(t.handle))?.handle || TX_PAGES[0].handle)}), so a Google search for a treatment can lead straight to its page. The pages show the same content as now; you keep editing treatments in Studio.</p></div>
    ${TP.err ? `<p class="note">${esc(TP.err)}</p><button class="b-sec" id="tpRe">Check again</button>`
      : n === all ? `<p><b>All ${all} treatment pages are set up.</b></p>`
      : `<p><b>${n} of ${all}</b> set up.</p>${TP.busy ? `<p>Creating… keep this page open.</p>` : `<button class="b-pri" id="tpGo">${n ? "Create the missing pages" : `Create the ${all} treatment pages`}</button>`}`}
    ${TP.log.length ? `<p class="note">To check:<br>${TP.log.map(esc).join("<br>")}</p>` : ""}</section>`;
};
{ const jv = V.journal; V.journal = () => tpCard() + jv() }
document.addEventListener("click", e => { if (e.target.closest("#tpGo")) tpRun(); if (e.target.closest("#tpRe")) { TP.have = null; TP.err = ""; go() } });

window.Studio = { LIVE, sb, Store, esc, rich, src, toast, sheet, closeSheet, svg, go, route, today, ago, tName, D, LS, uid, fmtDate, inlinePicker, library, PAGES_LINKS, SITEish };
addEventListener("DOMContentLoaded", start);
})();
