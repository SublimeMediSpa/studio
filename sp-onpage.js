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
