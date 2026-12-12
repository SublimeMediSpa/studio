/* Studio · Edit on page: runs only inside Studio's copy of the website. Hover a photo, click "Change photo". */
(function () {
  var P; try { P = window.parent !== window && window.parent.StudioPage } catch (e) {} if (!P) return;
  var css = document.createElement("style");
  css.textContent = ".se-hl{outline:3px solid #b8955a!important;outline-offset:-3px;cursor:pointer!important}.se-btn{position:fixed;z-index:2147483647;background:#1f2a24;color:#fff;font:500 13px/1 Raleway,system-ui,sans-serif;padding:10px 14px;border-radius:999px;border:0;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;display:none}.se-btn:hover{background:#b8955a}";
  document.head.appendChild(css);
  var btn = document.createElement("button"); btn.className = "se-btn"; btn.textContent = "Change photo"; document.body.appendChild(btn);
  var cur = null, hideT = null;
  var keyOf = function (im) { return window.S && S.photoKey ? S.photoKey(im) : "" };
  var place = function (im) {
    var r = im.getBoundingClientRect(); if (r.width < 40 || r.height < 30) return false;
    btn.style.display = "block"; btn.style.left = Math.max(8, r.left + r.width / 2 - btn.offsetWidth / 2) + "px"; btn.style.top = Math.max(8, r.top + Math.min(r.height / 2, 120) - 18) + "px"; return true };
  var show = function (im) { if (cur && cur !== im) cur.classList.remove("se-hl"); cur = im; im.classList.add("se-hl"); clearTimeout(hideT); if (!place(im)) hide() };
  var hide = function () { if (cur) cur.classList.remove("se-hl"); cur = null; btn.style.display = "none" };
  // photos under overlays (sliders, text on top) don't get hover, so look at every image under the pointer
  document.addEventListener("mousemove", function (e) {
    if (e.target === btn) { clearTimeout(hideT); return }
    var hit = null, els = document.elementsFromPoint(e.clientX, e.clientY);
    for (var i = 0; i < els.length; i++) { var el = els[i]; if (el.tagName === "IMG" && keyOf(el)) { var cs = getComputedStyle(el); if (cs.visibility !== "hidden" && +cs.opacity > .05) { hit = el; break } } }
    if (hit) show(hit); else { clearTimeout(hideT); hideT = setTimeout(hide, 250) }
  }, true);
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
