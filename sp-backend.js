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
    files(first: 100, sortKey: CREATED_AT, reverse: true, query: "media_type:IMAGE") { nodes { id alt createdAt fileStatus ... on MediaImage { image { url } } } }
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
}
let draftT = null, draftP = Promise.resolve();
function pushDraft() { clearTimeout(draftT); draftT = setTimeout(flushDraft, 1500) } // saved to Shopify a moment after she stops typing
function flushDraft() { clearTimeout(draftT); const v = K.draft; return draftP = draftP.then(() => setMeta([{ key: "draft", value: v }])).catch(() => {}) }
