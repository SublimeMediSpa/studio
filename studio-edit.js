/* Studio · Edit on page: runs only inside Studio's copy of the website. Hover a photo and click "Change photo",
   or hover text and click "Edit text" to type over it in place. */
(function () {
  var P; try { P = window.parent !== window && window.parent.StudioPage } catch (e) {} if (!P) return;
  var css = document.createElement("style");
  css.textContent = ".se-hl{outline:3px solid #b8955a!important;outline-offset:-3px;cursor:pointer!important}.se-btn{position:fixed;z-index:2147483647;background:#1f2a24;color:#fff;font:600 15px/1 Raleway,system-ui,sans-serif;padding:11px 16px;border-radius:999px;border:0;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;display:none}.se-btn:hover{background:#b8955a}.se-tl{outline:2px dashed #b8955a!important;outline-offset:3px}.se-ed{outline:2px solid #b8955a!important;outline-offset:4px;background:rgba(255,250,240,.9)!important;color:#1f2a24!important;cursor:text!important;-webkit-user-select:text!important;user-select:text!important}.se-bar{position:fixed;z-index:2147483647;display:flex;gap:6px;background:#1f2a24;padding:6px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.25)}.se-bar button{font:600 15px/1 Raleway,system-ui,sans-serif;border:0;border-radius:999px;padding:9px 14px;cursor:pointer;background:transparent;color:#fff}.se-bar .ok{background:#b8955a}.se-bar button:hover{background:#3a4a41}.se-bar .ok:hover{background:#a4824a}";
  document.head.appendChild(css);
  var btn = document.createElement("button"); btn.className = "se-btn"; btn.textContent = "Change photo"; document.body.appendChild(btn);
  var tbtn = document.createElement("button"); tbtn.className = "se-btn"; tbtn.textContent = "Edit text"; document.body.appendChild(tbtn);
  var tcur = null, editing = null, bar = null;
  var cur = null, hideT = null;
  var keyOf = function (im) { return window.S && S.photoKey ? S.photoKey(im) : "" };
  var place = function (im) {
    var r = im.getBoundingClientRect(); if (r.width < 40 || r.height < 30) return false;
    btn.style.display = "block"; btn.style.left = Math.max(8, r.left + r.width / 2 - btn.offsetWidth / 2) + "px"; btn.style.top = Math.max(8, r.top + Math.min(r.height / 2, 120) - 18) + "px"; return true };
  var show = function (im) { if (cur && cur !== im) cur.classList.remove("se-hl"); cur = im; im.classList.add("se-hl"); clearTimeout(hideT); if (!place(im)) hide() };
  var hide = function () { if (cur) cur.classList.remove("se-hl"); cur = null; btn.style.display = "none" };
  // photos under overlays (sliders, text on top) don't get hover, so look at every image under the pointer
  document.addEventListener("mousemove", function (e) {
    if (e.target === btn || e.target === tbtn || editing) { clearTimeout(hideT); return }
    var t = textAt(e.clientX, e.clientY);
    if (t) { hide(); showText(t); return } else hideText();
    var hit = null, els = document.elementsFromPoint(e.clientX, e.clientY);
    for (var i = 0; i < els.length; i++) { var el = els[i]; if (el.tagName === "IMG" && keyOf(el)) { var cs = getComputedStyle(el); if (cs.visibility !== "hidden" && +cs.opacity > .05) { hit = el; break } } }
    if (hit) show(hit); else { clearTimeout(hideT); hideT = setTimeout(hide, 250) }
  }, true);
  // text: the element under the pointer that holds words of its own (not the empty space around a photo)
  function textAt(x, y) {
    var el = document.elementFromPoint(x, y); if (!el || !S.textOwner) return null;
    var o = S.textOwner(el); if (!o) return null;
    var hasWords = false, r = document.createRange();
    var w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (!w.currentNode.nodeValue.trim()) continue; r.selectNodeContents(w.currentNode); var rs = r.getClientRects(); for (var i = 0; i < rs.length; i++) { var q = rs[i]; if (x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 4 && y <= q.bottom + 4) { hasWords = true; break } } if (hasWords) break }
    return hasWords ? o : null;
  }
  function showText(o) {
    if (tcur && tcur !== o) tcur.classList.remove("se-tl"); tcur = o; o.classList.add("se-tl"); clearTimeout(hideT);
    var r = o.getBoundingClientRect(); tbtn.style.display = "block";
    tbtn.style.left = Math.max(8, Math.min(innerWidth - tbtn.offsetWidth - 8, r.left)) + "px"; tbtn.style.top = (r.top > 46 ? r.top - 42 : r.bottom + 6) + "px";
  }
  function hideText() { if (tcur) tcur.classList.remove("se-tl"); tcur = null; tbtn.style.display = "none" }
  function startEdit(o) {
    if (editing) return; hideText(); hide();
    var orig = S.txtOrig(o), key = S.textKey(o), before = o.innerHTML; if (!orig || !key) return;
    editing = o; o.contentEditable = "true"; o.classList.add("se-ed"); o.focus();
    var sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(o); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
    bar = document.createElement("div"); bar.className = "se-bar";
    bar.innerHTML = '<button class="ok">Save</button><button class="no">Cancel</button>' + (o.dataset.tdone === "1" || before !== orig.html ? '<button class="og">Use original</button>' : "");
    document.body.appendChild(bar);
    var placeBar = function () { var r = o.getBoundingClientRect(); bar.style.left = Math.max(8, Math.min(innerWidth - bar.offsetWidth - 8, r.left)) + "px"; bar.style.top = (r.bottom + 10 + 44 < innerHeight ? r.bottom + 10 : Math.max(8, r.top - 54)) + "px" };
    placeBar(); addEventListener("scroll", placeBar, true);
    var done = function (to) {
      removeEventListener("scroll", placeBar, true); o.contentEditable = "false"; o.removeAttribute("contenteditable"); o.classList.remove("se-ed"); bar.remove(); bar = null; editing = null;
      if (to === null) { o.innerHTML = before; return }
      o.innerHTML = to; o.dataset.tdone = "1";
      P.text({ key: key, from: orig.text, fromHtml: orig.html, to: to === orig.html ? null : to, page: S.photoPage() });
    };
    bar.querySelector(".ok").onclick = function (e) { e.preventDefault(); var h = S.cleanText(o.innerHTML); if (!h.replace(/<[^>]+>/g, "").trim()) { alert("The text can't be empty. Click Use original or Cancel."); return } done(h === S.cleanText(before) ? null : h) };
    bar.querySelector(".no").onclick = function (e) { e.preventDefault(); done(null) };
    var og = bar.querySelector(".og"); if (og) og.onclick = function (e) { e.preventDefault(); done(orig.html) };
    o.onkeydown = function (e) { if (e.key === "Escape") { e.preventDefault(); done(null) } else if (e.key === "Enter" && !e.shiftKey && /^(H\d|A|BUTTON|LABEL|SUMMARY|DT|TH|TD)$/.test(o.tagName)) { e.preventDefault(); bar.querySelector(".ok").click() } };
    o.onpaste = function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData("text/plain"); document.execCommand("insertText", false, t) }; // plain words only, no outside styles
  }
  tbtn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (tcur) startEdit(tcur) });
  // while typing, links and buttons in the text don't fire
  document.addEventListener("click", function (e) { if (editing && editing.contains(e.target)) { e.preventDefault() } }, true);
  document.addEventListener("submit", function (e) { if (editing) e.preventDefault() }, true);
  addEventListener("scroll", function () { if (tcur && !editing) showText(tcur) }, true);
  addEventListener("scroll", function () { if (cur) place(cur) }, true);
  btn.addEventListener("click", function (e) {
    e.preventDefault(); e.stopPropagation(); if (!cur) return;
    var im = cur, k = keyOf(im), o = im.dataset.orig;
    P.pick({ key: k, src: im.getAttribute("src"), shown: im.currentSrc || im.src, alt: im.getAttribute("alt") || "", orig: o ? "../assets/" + o : "", page: S.photoPage() });
  });
  // links stay usable for moving between pages, but clicking a highlighted photo opens the picker instead
  document.addEventListener("click", function (e) { if (cur && (e.target === cur || cur.contains(e.target))) { e.preventDefault(); e.stopPropagation(); btn.click() } }, true);
  window.__studioSet = function (k, s, alt) { document.querySelectorAll("img").forEach(function (im) { if (keyOf(im) === k) { im.removeAttribute("srcset"); im.src = s; if (alt) im.alt = alt } }) };
})();
