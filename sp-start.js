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
