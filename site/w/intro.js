/* Sublime MediSpa · first-load intro: her S logo drawn in on full green, then the panel lifts away.
   Plays once per visit (sessionStorage). Loaded in <head> so the green covers the page before anything paints. */
(function () {
  var seen = false;
  try { seen = sessionStorage.getItem("sublime-intro") === "1" } catch (e) {}
  if (seen || /[?&]nointro\b/.test(location.search)) { window.SUBLIME_INTRO = Promise.resolve(); return }
  var root = document.documentElement; root.classList.add("intro");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var done; window.SUBLIME_INTRO = new Promise(function (r) { done = r });

  function build() {
    var el = document.createElement("div");
    el.id = "intro"; el.setAttribute("role", "presentation");
    el.innerHTML =
      '<div class="in-wrap">' +
      '<svg class="in-s" viewBox="0 0 160 250" aria-hidden="true">' +
      '<path class="a1" pathLength="1" d="M78 5A77 77 0 0 0 78 159"/>' +
      '<path class="a2" pathLength="1" d="M78 21A61 61 0 0 0 78 143"/>' +
      '<path class="a3" pathLength="1" d="M82 85A80 80 0 0 1 82 245"/>' +
      '<path class="a4" pathLength="1" d="M82 101A64 64 0 0 1 82 229"/></svg>' +
      '</div>' +
      '<button class="in-skip" type="button">Skip</button>';
    document.body.appendChild(el);
    root.classList.add("intro-on");
    var finished = false;
    function finish() {
      if (finished) return; finished = true;
      el.classList.add("lift");
      try { sessionStorage.setItem("sublime-intro", "1") } catch (e) {}
      setTimeout(function () { root.classList.remove("intro", "intro-on"); done() }, reduce ? 150 : 520); // let the page start animating as the panel rises
      setTimeout(function () { el.remove() }, reduce ? 400 : 1300);
    }
    el.querySelector(".in-skip").onclick = finish;
    el.addEventListener("click", function (e) { if (e.target === el) finish() });
    addEventListener("keydown", function k(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { finish(); removeEventListener("keydown", k) } });
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("go") }) });
    setTimeout(function () { el.classList.add("go") }, 60); // in case animation frames are paused
    setTimeout(finish, reduce ? 700 : 2550);
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
