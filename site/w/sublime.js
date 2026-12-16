/* Sublime MediSpa · shared chrome + helpers for every page (local prototype).
   Header (with treatments menu), footer, bag drawer, toast, content-block renderer. */
(function () {
document.documentElement.classList.add("js");
if (!document.body.dataset.chrome) document.body.dataset.chrome = "min"; // Garoa header on every page
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const money = n => "$" + Number(n).toFixed(2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- site map: every page on her current site ---------- */
const TX = {
  "Laser & light": [["laser-treatments/laser-hair-removal","Laser Hair Removal"],["laser-treatments/limelight-ipl-photo-rejuvenation","LimeLight IPL"],["laser-treatments/laser-genesis","Laser Genesis"],["laser-treatments/2d-skin-rejuvenation","2D Skin Rejuvenation"],["laser-treatments/laser-vein-removal","Laser Vein Removal"],["laser-treatments/skin-rejuvenation","Skin Rejuvenation"]],
  "Skin care": [["skin-care/cosmelan-peel-depigmenting-melasma-treatment","Cosmelan Peel"],["skin-care/skinpen-microneedling","SkinPen Microneedling"],["skin-care/bela-md","BELA MD"],["skin-care/facials","Facials"],["skin-care/fire-ice-facial","Fire & Ice Facial"],["skin-care/chemical-peels","Chemical Peels"],["skin-care/perfect-derma-peel","Perfect Derma Peel"],["skin-care/afa-peels","AFA Peels"],["skin-care/dermaplaning","Dermaplaning"],["skin-care/celluma-light-therapy","Celluma Light Therapy"],["skin-care/visia-skin-analysis","VISIA Skin Analysis"]],
  "More": [["injectables","Injectables"],["sugared","Sugared by Maggie"]]
};
const VAGARO = "https://www.vagaro.com/sublimemedispa"; // her real Vagaro booking page (from her current site)
const VAGARO_LINKS = { // her real Vagaro "Buy now" links, taken from her current Packages / Memberships pages
  "DermaGen":"https://www.vagaro.com/cl/W9mH-oI6ss17dSROxeF-StRv~HMjOE5hMFiRExNrLTY=","Genesis Glow":"https://www.vagaro.com/cl/tSNnCytVPb95ReRLFLCOHykjfjFVDaDxvNXyuqfdig8=","Bela MD Platinum":"https://www.vagaro.com/cl/Q3Garw9-ByfJCtuTYfcvEfkefFbO0NOCeIuGphnGFL8=",
  "Fire & Ice":"https://www.vagaro.com/cl/oaAKgiXUfiIhf2NVAWCm4Qv9kuDbvYCyITovIdkkdws=","MicroGen":"https://www.vagaro.com/cl/lVfrxgQPWqxhAt3OqFBJnDgNzz4hb0W6CVWGcVeBSPg=","Skin Renew":"https://www.vagaro.com/cl/jETCVfFPv4hrwrePV~qEXfbsxtLMe4wgfhuumFZINyw=",
  "Signature Skin Membership":"https://www.vagaro.com/cl/KGGjuSLiwON8pj1gCgW~5Y3yeVM~b2danx~gag9zpfU=","Sublime Membership":"https://www.vagaro.com/cl/Vs6DAKmpQet1DvmQdylHhW~giShuVO0zMUVf35n1G0Y=",
  "Skin Gym Membership":"https://www.vagaro.com/cl/C5V1ZDsLwmdAcc6w8g3R2PqmOOwO0hSNRO8Epsrwb8M=","Laser Hair Removal – 4 Body Areas":"https://www.vagaro.com/cl/rtKwod2voylCqSfoDCCDLV5npoWh1~TtYTIADNzVocg=",
  "memberships":"https://www.vagaro.com/sublimemedispa/memberships","gift":"https://www.vagaro.com/sublimemedispa/gift-certificates" };
const SQUARE_MAGGIE = "https://book.squareup.com/appointments/04yipo3tnyowq5/location/LEBCXG1PD5FWD/services";
/* injectables are booked with Nurse Evalina on her own website */
const EVALINA = "https://www.evalinaaesthetics.com/";
/* Studio: treatments Cherine added (each has its own page) and the menu order / hidden treatments */
const NEWTX = Object.fromEntries(((window.SITE && window.SITE.newTx) || []).map(t => [t.slug, t]));
(() => { const M = (window.SITE && window.SITE.menu) || {}, hide = new Set(M.hide || []), ord = M.order || [];
  for (const t of Object.values(NEWTX)) { const g = TX[t.group] ? t.group : "Skin care"; if (!TX[g].some(([s]) => s === t.slug)) TX[g].push([t.slug, t.name]); if (window.SUB_TXH && t.handle) SUB_TXH[t.slug] = t.handle }
  for (const g of Object.keys(TX)) { TX[g] = TX[g].filter(([s]) => !hide.has(s)); if (ord.length) TX[g].sort((a, b) => (ord.indexOf(a[0]) + 1 || 999) - (ord.indexOf(b[0]) + 1 || 999)) } })();
const txUrl = slug => slug === "sugared" ? SQUARE_MAGGIE : slug === "injectables" ? EVALINA : `treatment.html?p=${encodeURIComponent(slug)}`;
/* partner sites (Evalina, Maggie) open in a new tab wherever they are linked */
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a && (a.href.startsWith(EVALINA) || a.href.startsWith(SQUARE_MAGGIE)) && !a.target) { a.target = "_blank"; a.rel = "noopener" } }, true);

/* ---------- header ---------- */
const page = document.body.dataset.page || "";
const navLink = (href, label, key) => `<a href="${href}" class="${page === key ? "on" : ""}">${label}</a>`;
document.body.insertAdjacentHTML("afterbegin", `
<header id="hdr"><div class="in">
  <nav class="mono main-nav" aria-label="Main">
    <div class="dd"><a href="treatments.html" class="${page === "treatments" ? "on" : ""}">Treatments</a>
      <div class="mega"><div class="mega-in">${Object.entries(TX).map(([g, l]) => `<div><span class="mono">${g}</span>${l.map(([s, n]) => `<a href="${txUrl(s)}">${n}</a>`).join("")}</div>`).join("")}
        <div class="mega-cta"><span class="mono">Not sure?</span><b>Start with a free consultation.</b><a class="btn" href="book.html#consult">Book a consultation</a></div></div></div></div>
    <a href="${txUrl("injectables")}" target="_blank" rel="noopener">Injectables</a>
    ${navLink("concerns.html", "Skin concerns", "concerns")}${navLink("shop.html", "Shop", "shop")}
    <div class="dd"><a href="memberships.html" class="${["memberships","packages","promotions","gift-cards"].includes(page) ? "on" : ""}">Offers</a>
      <div class="mega small"><div class="mega-in">${[["memberships.html","Memberships"],["packages.html","Treatment packages"],["promotions.html","Promotions"],["gift-cards.html","Gift cards"]].map(([h, n]) => `<a href="${h}">${n}</a>`).join("")}</div></div></div>
    ${navLink("about.html", "About", "about")}${navLink("journal.html", "Journal", "journal")}
  </nav>
  <a class="logo" href="index.html" aria-label="Sublime MediSpa home"><span class="lg-w"><span class="a">sublime</span><span class="b">MEDISPA</span></span></a>
  <div class="r mono"><a class="hide tel-h" href="tel:+16132247086" aria-label="Call (613) 224-7086"><svg class="tel-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16.4v2.8a1.9 1.9 0 0 1-2.1 1.9 18.6 18.6 0 0 1-8.1-2.9 18.3 18.3 0 0 1-5.6-5.6A18.6 18.6 0 0 1 2.3 4.5 1.9 1.9 0 0 1 4.2 2.4H7a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.6a1.9 1.9 0 0 1-.4 2L8 9.8a15 15 0 0 0 5.6 5.6l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.7.6 2.6.7a1.9 1.9 0 0 1 1.6 1.9z"/></svg><span class="tel-t">(613) 224-7086</span></a><a class="hide" href="contact.html">Contact</a><button id="bagBtn" class="bag-btn">Bag (<span id="bagN">0</span>)</button><a class="btn" href="book.html">Book</a>
    <button class="menu-btn" id="menuBtn" aria-label="Open menu">Menu</button></div>
</div></header>
<div class="mnav" id="mnav" aria-hidden="true"><button class="x" id="mClose" aria-label="Close menu">×</button>
  <a href="index.html">Home</a><a href="treatments.html">Treatments</a><a href="concerns.html">Skin concerns</a><a href="shop.html">Shop</a><a href="memberships.html">Memberships</a><a href="packages.html">Packages</a><a href="promotions.html">Promotions</a><a href="gift-cards.html">Gift cards</a><a href="about.html">About</a><a href="journal.html">Journal</a><a href="contact.html">Contact</a>
  <a class="btn light" href="book.html" style="margin-top:24px;align-self:flex-start">Book a consultation</a></div>`);

/* ---------- newsletter sign-up (spec D7) ----------
   CASL: typing an email and pressing Sign up is the opt-in (CRTC allows that); the line under the button says what they agree to.
   Local only for now (like tracking): sign-ups are kept in this browser for Studio. Hidden on the public build
   until /api/subscribe exists, so nobody signs up to a list that can't receive email yet. */
const NL_ON = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || !!window.SUBLIME_EMAIL;
const NL_TEXT = "By signing up, you agree to receive offers and skin tips from Sublime MediSpa by email. You can unsubscribe anytime.";
document.body.insertAdjacentHTML("beforeend", (NL_ON && !/\/admin\//.test(location.pathname) ? `
<section class="nl" aria-labelledby="nlH"><div class="nl-t"><span class="mono">Newsletter</span><h2 id="nlH">Offers and skin tips, <em>about once a month</em></h2></div>
  <form class="nl-f" id="nlF" novalidate><div class="nl-row"><input type="email" id="nlE" placeholder="Your email" aria-label="Your email" autocomplete="email"><p class="nl-msg" id="nlM" role="status"></p><button class="pill" id="nlB">Sign up</button></div>
  <p class="nl-ck"><span>${NL_TEXT}</span></p></form></section>` : "") + `
<footer>
  <div><span class="big"><span class="lg-w"><span class="a" style="color:#f5eee4">sublime</span><span class="b">MEDISPA</span></span></span><br>111 Colonnade Road, Suite 200<br>Nepean, Ontario K2E 7M3<br><a href="mailto:info@sublimemedispa.com">info@sublimemedispa.com</a><br><a href="tel:+16132247086">(613) 224-7086</a></div>
  <div class="f-hrs"><span class="mono">Hours</span><span><i>Sun</i> <b>Closed</b></span><span><i>Mon</i> <b>10 am – 1 pm</b></span><span><i>Tues – Wed</i> <b>10 am – 6 pm</b></span><span><i>Thurs – Fri</i> <b>10 am – 7 pm</b></span><span><i>Sat</i> <b>10 am – 5 pm</b></span></div>
  <div><span class="mono">Explore</span><a href="treatments.html">Treatments</a><br><a href="concerns.html">Skin concerns</a><br><a href="shop.html">Shop</a><br><a href="memberships.html">Memberships</a><br><a href="gift-cards.html">Gift cards</a><br><a href="promotions.html">Promotions</a><br><a href="about.html">About</a><br><a href="journal.html">Journal</a></div>
  <div><span class="mono">Visit</span><a href="book.html">Book now</a><br><a href="contact.html">Contact</a><br><a href="https://www.instagram.com/sublimemedispa/" target="_blank" rel="noopener">Instagram</a><br><a href="https://www.facebook.com/SublimeMediSpa" target="_blank" rel="noopener">Facebook</a></div>
</footer>
<div class="fine mono"><span>© 2026 Sublime MediSpa · <a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · <a href="shipping.html">Shipping</a><span id="privChoices" hidden> · <a href="#" onclick="SublimePrivacy&&SublimePrivacy();return false">Privacy choices</a></span></span><span>Nepean · Ottawa · Since 1992</span></div>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Your bag" aria-hidden="true">
  <div class="dr-h"><span class="mono">Your bag</span><button class="x" id="bagClose" aria-label="Close bag">×</button></div>
  <div class="dr-b" id="bagLines"></div>
  <div class="dr-f"><div class="row"><span>Subtotal</span><b id="bagSub">$0.00</b></div><small>Taxes and shipping calculated at checkout. Prices in CAD. Free pickup at the clinic.</small><button class="btn" id="checkout" type="button">Checkout</button><span class="co-err" id="coErr" role="status"></span></div>
</aside>
<div class="toast mono" id="toast" role="status"></div>`);

/* menus */
const mnav = $("#mnav");
if (document.body.dataset.chrome === "min") { // Garoa-style: ☰ Menu · wordmark · Book + Bag
  const mb = $("#menuBtn"); mb.innerHTML = `<span class="burger" aria-hidden="true"><i></i><i></i></span>Menu`; mb.classList.add("min-menu");
  $("#bagBtn").insertAdjacentHTML("afterbegin", `<svg class="bag-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg>`); $("#bagBtn").setAttribute("aria-label", "Open bag");
  $("header .in").insertBefore(mb, $("header .in").firstChild);
}
mnav.innerHTML = `<button class="x" id="mClose" aria-label="Close menu">×</button>
  <div class="mn-l">${[["index.html","Home"],["treatments.html","Treatments"],[txUrl("injectables"),"Injectables"],["concerns.html","Skin concerns"],["shop.html","Shop"],["packages.html","Packages"],["promotions.html","Promotions"],["gift-cards.html","Gift cards"],["memberships.html","Memberships"],["about.html","About"],["journal.html","Journal"]].map(([h, n], i) => `<a href="${h}" style="--i:${i}">${n}</a>`).join("")}</div>
  <div class="mn-r"><span class="mono">Visit</span><p>111 Colonnade Road, Suite 200<br>Nepean, Ontario K2E 7M3</p><a href="tel:+16132247086">(613) 224-7086</a><a href="contact.html">Contact</a><a class="btn light" href="book.html#consult">Book a consultation</a></div>`;
$("#menuBtn").onclick = () => { mnav.classList.add("open"); mnav.setAttribute("aria-hidden", "false") };
$("#mClose").onclick = () => { mnav.classList.remove("open"); mnav.setAttribute("aria-hidden", "true") };

/* ---------- bag (all 64 products) ---------- */
const PRODUCTS = window.PRODUCTS || [];
const PBY = Object.fromEntries(PRODUCTS.map(p => [p.h, p]));
const pimg = p => `../assets/shop-clean/${p.img.replace(/\.\w+$/, ".png")}`; // normalised cutouts, one size + padding
let bag = store.get("sublime-bag2", {});
const drawer = $("#drawer"), scrim = $("#scrim");
const openBag = () => { $("#toast").classList.remove("on"); drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden", "false") };
const closeBag = () => { drawer.classList.remove("on"); scrim.classList.remove("on"); drawer.setAttribute("aria-hidden", "true") };
/* checkout: create a real Shopify cart from the bag, then go to her Shopify checkout */
// anonymous visitor id (only if they allowed analytics), so Studio can tell which site visits led to an order
const vidAttr = () => { try { const c = JSON.parse(localStorage.getItem("sublime.consent") || "null"), v = JSON.parse(localStorage.getItem("sublime.vid") || "null"); return c && c.v === "all" && v ? [{ key: "_vid", value: String(v) }] : [] } catch { return [] } };
async function checkout() {
  const hs = Object.keys(bag).filter(h => PBY[h] && PBY[h].vid), btn = $("#checkout"), err = $("#coErr");
  if (!hs.length) return; err.textContent = ""; btn.disabled = true; btn.textContent = "Opening checkout…";
  const lines = hs.map(h => ({ merchandiseId: "gid://shopify/ProductVariant/" + PBY[h].vid, quantity: bag[h] }));
  const permalink = () => `https://${(window.SHOPIFY || {}).domain || "shop.sublimemedispa.com"}/cart/` + hs.map(h => PBY[h].vid + ":" + bag[h]).join(",");
  try {
    const C = window.SHOPIFY; if (!C) throw 0;
    const r = await fetch(`https://${C.domain}/api/${C.api}/graphql.json`, { method: "POST", headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": C.token },
      body: JSON.stringify({ query: "mutation($l:[CartLineInput!]!,$a:[AttributeInput!]){cartCreate(input:{lines:$l,attributes:$a}){cart{checkoutUrl} userErrors{message}}}", variables: { l: lines, a: vidAttr() } }) });
    const d = await r.json(), c = d.data && d.data.cartCreate;
    if (c && c.userErrors && c.userErrors.length) { err.textContent = c.userErrors[0].message; btn.disabled = false; btn.textContent = "Checkout"; return }
    if (!c || !c.cart) throw 0;
    location.href = c.cart.checkoutUrl;
  } catch (e) { location.href = permalink() }
}
$("#checkout").onclick = checkout;
$("#bagBtn").onclick = openBag; $("#bagClose").onclick = closeBag; scrim.onclick = closeBag;
addEventListener("keydown", e => { if (e.key === "Escape") { closeBag(); mnav.classList.remove("open") } });
function renderBag() {
  const hs = Object.keys(bag).filter(h => PBY[h]);
  $("#bagN").textContent = hs.reduce((a, h) => a + bag[h], 0); $("#checkout").disabled = !hs.length; $("#bagBtn").classList.toggle("has", hs.length > 0);
  $("#bagSub").textContent = money(hs.reduce((a, h) => a + bag[h] * PBY[h].price, 0));
  $("#bagLines").innerHTML = hs.length ? hs.map(h => { const p = PBY[h]; return `<div class="li"><a class="st" href="product.html?p=${encodeURIComponent(h)}"><img src="${pimg(p)}" alt=""></a><div><span class="mono">${esc(p.v)}</span><b>${esc(p.t)}</b><div class="qty"><button data-d="${esc(h)}" aria-label="One less">−</button><span>${bag[h]}</span><button data-u="${esc(h)}" aria-label="One more">+</button></div></div><div class="pr">${money(bag[h] * p.price)}</div></div>` }).join("")
    : `<div class="empty">Your bag is empty.<br><a class="ul" href="shop.html">Visit the shop</a></div>`;
  $$("#bagLines [data-d]").forEach(b => b.onclick = () => { bag[b.dataset.d]--; if (bag[b.dataset.d] <= 0) delete bag[b.dataset.d]; save() });
  $$("#bagLines [data-u]").forEach(b => b.onclick = () => { bag[b.dataset.u]++; save() });
}
const save = () => { store.set("sublime-bag2", bag); renderBag() };

/* ---------- site search (top of the menu, and the Search button in the header) ----------
   Searches treatments (name, plain-word concerns, the page's own text), her shop products, Journal articles and the site's pages.
   Typo tolerant ("cosmalan", "microneedeling") and plain words map to treatments ("botox", "dark spots", "redness"). */
const SRCH = (() => {
  const norm = v => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[®™©]/g, "").toLowerCase();
  const words = v => norm(v).split(/[^a-z0-9$]+/).filter(Boolean);
  const STOP = new Set(["the","a","an","and","or","of","for","to","in","on","my","i","is","it","with","at","by","do","you","your","how","what","does","can","me","near","ottawa","nepean","treatment","treatments","best"]);
  /* plain words people type, per treatment (slug ends with) */
  const KW = {
    "laser-hair-removal": "hair removal laser unwanted hair ingrown legs bikini underarm brazilian face hair gentlemax candela",
    "limelight-ipl-photo-rejuvenation": "ipl photofacial redness rosacea sun spots brown spots age spots pigmentation sun damage freckles broken capillaries flushing",
    "laser-genesis": "wrinkles fine lines pores redness collagen texture anti aging rejuvenation scars glow",
    "2d-skin-rejuvenation": "wrinkles fine lines texture tone sun spots redness anti aging rejuvenation glow",
    "laser-vein-removal": "spider veins veins broken capillaries redness legs face vessels",
    "skin-rejuvenation": "anti aging wrinkles fine lines tone texture glow rejuvenation bela md",
    "cosmelan-peel-depigmenting-melasma-treatment": "melasma pigmentation hyperpigmentation dark spots brown spots sun spots mask peel depigmentation uneven tone",
    "skinpen-microneedling": "microneedling acne scars scars wrinkles fine lines pores texture stretch marks collagen induction",
    "bela-md": "hydrafacial facial hydration glow pores blackheads extraction dull dry",
    "facials": "facial facials glow hydration relaxing clean pores dull dry is clinical",
    "fire-ice-facial": "facial resurfacing glow red carpet event dull texture",
    "chemical-peels": "peel peels acne pigmentation texture dull scars exfoliation",
    "perfect-derma-peel": "peel pigmentation acne melasma aging wrinkles",
    "afa-peels": "peel acne sensitive skin breakouts",
    "dermaplaning": "peach fuzz exfoliation dull vellus hair smooth makeup",
    "celluma-light-therapy": "led light therapy acne inflammation healing redness",
    "visia-skin-analysis": "skin analysis consultation camera assessment",
    "injectables": "botox tox filler fillers lips injections neurotoxin nurse evalina wrinkles frown lines dysport",
    "sugared": "sugaring waxing hair removal brows maggie"
  };
  const SITE_PAGES = [
    ["book.html", "Book an appointment", "book booking appointment consultation free consultation schedule reserve vagaro"],
    ["contact.html", "Contact & location", "contact hours open address location directions phone call email parking map colonnade"],
    ["packages.html", "Treatment packages", "packages bundles save deal price prices cost"],
    ["memberships.html", "Memberships", "membership memberships monthly subscription save"],
    ["promotions.html", "Promotions", "promotions promo sale deals specials discount offer"],
    ["gift-cards.html", "Gift cards", "gift card cards certificate present voucher"],
    ["shop.html", "Shop all products", "shop store buy products skincare skin care"],
    ["concerns.html", "Skin concerns", "concerns concern problem acne aging pigmentation redness"],
    ["treatments.html", "All treatments", "treatments services menu"],
    ["about.html", "About Sublime MediSpa", "about cherine team clinic story since 1992"],
    ["journal.html", "Journal", "journal blog articles news tips"],
    ["shipping.html", "Shipping & returns", "shipping delivery returns refund pickup"],
    ["privacy.html", "Privacy policy", "privacy"], ["terms.html", "Terms of use", "terms"]
  ];
  let IDX = null;
  const txt = b => (b || []).map(x => x && typeof x.x === "string" ? x.x : "").join(" ");
  function build() {
    const out = [];
    for (const [grp, list] of Object.entries(TX)) for (const [slug, name] of list) {
      const P = PAGES[slug] || {}, k = Object.keys(KW).find(s => slug.endsWith(s)) || "";
      out.push({ g: "Treatments", t: name, sub: grp, u: txUrl(slug), ext: /^https?:/.test(txUrl(slug)), tw: words(name), kw: words(KW[k] || ""), body: norm(txt(P.blocks) + " " + (P.desc || "")), w: 3 });
    }
    for (const pr of PRODUCTS) out.push({ g: "Products", t: pr.t, sub: (pr.v || "") + (pr.price ? " · " + money(pr.price) : ""), u: `product.html?p=${encodeURIComponent(pr.h)}`, img: pr.img ? pimg(pr) : "", tw: words(pr.t + " " + (pr.v || "")), kw: words(pr.type || ""), body: norm(pr.desc || ""), w: 2 });
    for (const po of (window.POSTS || [])) out.push({ g: "Journal", t: po.title, sub: "Article", u: po.u || `post.html?p=${encodeURIComponent(po.s)}`, tw: words(po.title), kw: [], body: norm(po.desc || ""), w: 1 });
    for (const [u, t, k] of SITE_PAGES) out.push({ g: "Pages", t, sub: "", u, tw: words(t), kw: words(k), body: "", w: 1.5 });
    return out;
  }
  /* one typo allowed for words of 4+ letters, two for 8+ */
  function near(a, b) {
    if (a === b) return true; const la = a.length, lb = b.length, max = la >= 8 ? 2 : la >= 4 ? 1 : 0; if (!max || Math.abs(la - lb) > max) return false;
    let prev = Array.from({ length: lb + 1 }, (_, i) => i);
    for (let i = 1; i <= la; i++) { const cur = [i]; let best = i; for (let j = 1; j <= lb; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]) } if (best > max) return false; prev = cur }
    return prev[lb] <= max;
  }
  function score(it, toks) {
    let total = 0;
    for (const q of toks) {
      let s = 0;
      if (it.tw.some(w => w === q)) s = 10; else if (it.tw.some(w => w.startsWith(q))) s = 8;
      else if (it.kw.some(w => w === q)) s = 7; else if (q.length >= 3 && it.kw.some(w => w.startsWith(q))) s = 6;
      else if (it.tw.some(w => w.length > 3 && near(q, w.slice(0, Math.max(q.length, Math.min(w.length, q.length + 2)))) || near(q, w))) s = 5;
      else if (it.kw.some(w => near(q, w))) s = 4;
      else if (q.length >= 3 && it.body.includes(q)) s = 1.5;
      if (!s) return 0; total += s;
    }
    const full = norm(it.t), qq = toks.join(" ");
    if (full.startsWith(qq)) total += 6; else if (full.includes(qq)) total += 3;
    return total * it.w;
  }
  function find(q) {
    IDX = IDX || build();
    const toks = words(q).filter(w => !STOP.has(w)); if (!toks.length) return [];
    return IDX.map(it => [score(it, toks), it]).filter(r => r[0] > 0).sort((a, b) => b[0] - a[0]).map(r => r[1]);
  }
  return { find, norm, words };
})();
(function searchUI() {
  const box = document.createElement("div"); box.className = "mn-s";
  box.innerHTML = `<form role="search" onsubmit="return false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg><input type="search" id="mnQ" placeholder="Search treatments, concerns, products…" aria-label="Search the site" autocomplete="off" enterkeyhint="search"><button type="button" class="mn-sx" aria-label="Clear search" hidden>×</button></form>
    <div class="mn-try"><span class="mono">Popular</span>${["Laser hair removal", "Acne", "Melasma", "Facials", "Botox", "Gift cards"].map(t => `<button type="button">${t}</button>`).join("")}</div>
    <div class="mn-res" id="mnRes" role="listbox" aria-label="Search results"></div>`;
  mnav.insertBefore(box, mnav.querySelector(".mn-l"));
  if (matchMedia("(max-width:760px)").matches) box.querySelector("input").placeholder = "Search treatments, products…"; // fits a phone without being cut
  const q = box.querySelector("#mnQ"), res = box.querySelector("#mnRes"), clr = box.querySelector(".mn-sx");
  const hl = (t, toks) => { let h = esc(t); for (const w of toks.filter(w => w.length > 1)) h = h.replace(new RegExp("(^|[^a-z])(" + w.replace(/[^a-z0-9]/g, "") + ")", "gi"), "$1<mark>$2</mark>"); return h };
  const LIM = { Treatments: 6, Products: 6, Journal: 4, Pages: 4 };
  let tmr = null, posts = null;
  /* on Shopify the Journal is a real blog: ask Shopify's own search for matching articles */
  const shopArticles = async v => { if (/^(localhost|127\.)/.test(location.hostname) || window.POSTS) return [];
    try { const r = await fetch(`/search/suggest.json?q=${encodeURIComponent(v)}&resources[type]=article&resources[limit]=4`).then(r => r.json()); return ((r.resources || {}).results || {}).articles || [] } catch { return [] } };
  async function run() {
    const v = q.value.trim(); clr.hidden = !v; mnav.classList.toggle("searching", !!v);
    if (!v) { res.innerHTML = ""; return }
    const toks = SRCH.words(v), hits = SRCH.find(v), groups = {};
    for (const h of hits) { (groups[h.g] = groups[h.g] || []); if (groups[h.g].length < LIM[h.g]) groups[h.g].push(h) }
    const draw = arts => {
      if (arts && arts.length) groups.Journal = arts.map(a => ({ g: "Journal", t: a.title, sub: "Article", u: a.url }));
      const order = ["Treatments", "Pages", "Products", "Journal"].filter(g => groups[g] && groups[g].length);
      res.innerHTML = order.length ? order.map(g => `<div class="mn-g"><span class="mono">${g}</span>${groups[g].map(h => `<a href="${esc(h.u)}"${h.ext ? ' target="_blank" rel="noopener"' : ""} role="option">${h.img ? `<img src="${esc(h.img)}" alt="" loading="lazy">` : ""}<span><b>${hl(h.t, toks)}</b>${h.sub ? `<small>${esc(h.sub)}</small>` : ""}</span></a>`).join("")}</div>`).join("")
        : `<div class="mn-none"><b>No results for “${esc(v)}”</b><p>Try another word, like “acne” or “facial”, or call us at <a href="tel:+16132247086">(613) 224-7086</a> and we'll help.</p></div>`;
    };
    draw();
    if (v.length >= 3) { const mine = v; const arts = await shopArticles(v); if (q.value.trim() === mine && arts.length) draw(arts) }
  }
  q.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(run, 90) });
  q.addEventListener("keydown", e => {
    const items = [...res.querySelectorAll("a")], i = items.indexOf(document.activeElement);
    if (e.key === "Enter") { e.preventDefault(); const first = items[0]; if (first) first.click() }
    if (e.key === "ArrowDown" && items.length) { e.preventDefault(); items[0].focus() }
  });
  res.addEventListener("keydown", e => {
    const items = [...res.querySelectorAll("a")], i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); (items[i + 1] || items[i]).focus() }
    if (e.key === "ArrowUp") { e.preventDefault(); i > 0 ? items[i - 1].focus() : q.focus() }
  });
  clr.onclick = () => { q.value = ""; run(); q.focus() };
  box.querySelectorAll(".mn-try button").forEach(b => b.onclick = () => { q.value = b.textContent; run() });
  /* a Search button in the header opens the menu with the search box ready */
  const sb = document.createElement("button"); sb.className = "srch-btn"; sb.type = "button"; sb.setAttribute("aria-label", "Search");
  sb.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>`;
  $("header .r").insertAdjacentElement("afterbegin", sb);
  const openSearch = () => { mnav.classList.add("open"); mnav.setAttribute("aria-hidden", "false"); setTimeout(() => q.focus(), 60) };
  sb.onclick = openSearch;
  const oldOpen = $("#menuBtn").onclick; $("#menuBtn").onclick = () => { oldOpen && oldOpen() };
  addEventListener("keydown", e => { if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); openSearch() } });
  window.SublimeSearch = { open: openSearch, find: SRCH.find };
  /* phones: call and book sit in a thin bar above the header, so the logo row stays simple (menu · logo · search · bag) */
  const bk = $("header .r .btn"), bkHref = bk ? bk.getAttribute("href") : "book.html";
  document.body.insertAdjacentHTML("beforeend", `<div class="callbar"><a class="tb-call" href="tel:+16132247086" aria-label="Call (613) 224-7086">Call</a><a class="tb-book" href="${esc(bkHref)}" aria-label="Book">Book</a></div>`);
  { const cb = $(".callbar"), tick = () => cb && cb.classList.toggle("on", scrollY > innerHeight * 0.5); addEventListener("scroll", tick, { passive: true }); tick() } /* shows once they scroll: the first screen keeps its framing */
})();
let tt;
function addToBag(h, q = 1) {
  if (PBY[h] && PBY[h].avail === false) return;
  if (!PBY[h]) return; bag[h] = (bag[h] || 0) + q; save();
  const t = $("#toast"); t.innerHTML = `${esc(PBY[h].t)} added · <u style="cursor:pointer" id="tView">View bag</u>`; t.classList.add("on"); $("#tView").onclick = openBag;
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2400);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-add]"); if (!b) return; e.preventDefault(); e.stopPropagation(); addToBag(b.dataset.add);
  const l = b.textContent; b.classList.add("done"); b.textContent = l.trim() === "+" ? "✓" : "Added"; setTimeout(() => { b.classList.remove("done"); b.textContent = l }, 1300) });
renderBag();

/* product card (hairline cell) */
const pcard = p => `<div class="p"><a class="st" href="product.html?p=${encodeURIComponent(p.h)}"><img loading="lazy" src="${pimg(p)}" alt="${esc(p.t)}"></a><div class="m"><span class="mono">${esc(p.v)}</span><b>${esc(p.t)}</b><div class="row"><span>${money(p.price)}</span>${p.avail===false?`<span class="soldout">Sold out</span>`:`<button class="add" data-add="${esc(p.h)}">+ Add to bag</button>`}</div></div></div>`;

/* ---------- content renderer: her page blocks → editorial typography ---------- */
const PRICE = [/^(.+?)\s*[–-]\s*[–-]\s*[–-]\s*\$\s?([\d,.]+)(.*)$/, /^(.+?)\s+[–-]\s+\$\s?([\d,.]+)$/, /^(.+?)\s*\/\s*\$\s?([\d,.]+)$/, /^(.+?)\s+\$\s?([\d,.]+)$/];
function priceOf(t) { for (const r of PRICE) { const m = t.match(r); if (m && m[1].length < 80) return [m[1].replace(/[\s–-]+$/, ""), "$" + m[2] + (m[3] ? " " + m[3].replace(/^[\s–-]+/, "") : "")] } return null }
function renderBlocks(blocks, opts = {}) {
  const skip = new RegExp(opts.skip || "^(Schedule your treatment Today!|Still Have Questions\\?)$", "i");
  let html = "", list = [], prices = [], first = true, gi = 0, sec = null;
  /* price lists added in Studio for a section that has none (opts.adds: { "Section heading": [{item, price}] }) */
  const adds = opts.adds || {}, table = rows => `<div class="prices">${rows.filter(r => r.item || r.price).map(r => `<div><span>${esc(r.item)}</span><i></i><b>${esc(r.price)}</b></div>`).join("")}</div>`;
  const flushSec = () => { if (sec && !sec.had && adds[sec.k] && adds[sec.k].some(r => r.item || r.price)) html += table(adds[sec.k]); sec = null };
  const flushList = () => { if (list.length) { html += `<ul class="bl">${list.map(x => `<li>${x}</li>`).join("")}</ul>`; list = [] } };
  const flushPrices = () => { if (prices.length) { if (sec) sec.had = true; const o = opts.prices && opts.prices[gi++]; if (o) prices = o.filter(r => r.item || r.price).map(r => [r.item, r.price]); if (prices.length) html += `<div class="prices">${prices.map(([n, p]) => `<div><span>${esc(n)}</span><i></i><b>${esc(p)}</b></div>`).join("")}</div>`; prices = [] } };
  /* clean: no images, no "Book Now" stubs, "●" paragraphs become list items, empty headings dropped */
  const bs = blocks.filter(b => b.t !== "img" && b.x.trim() && !/^(Book Now|Book a consultation|​)$/i.test(b.x.trim()))
    .map(b => b.t === "p" && /^[●•▪]\s*/.test(b.x) ? { t: "li", x: b.x.replace(/^[●•▪]\s*/, "") } : b);
  const lvl = t => /^h\d$/.test(t) ? +t[1] : 9;
  const nice = x => x === x.toUpperCase() && /[A-Z]{3}/.test(x) ? x.charAt(0) + x.slice(1).toLowerCase().replace(/\b(ottawa|visia|ipl|bela md|afa|is clinical|limelight|gentlemax|elite iq|cosmelan|skinpen|celluma)\b/g, w => w.replace(/\b\w/g, c => c.toUpperCase())) : x;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i], nx = bs[i + 1];
    if (b.t === "raw") { flushList(); flushPrices(); flushSec(); html += b.html; continue } /* a section added in Studio (treatment.html) */
    const x = b.x.trim(); if (skip.test(x)) continue;
    if (b.t === "h1") { if (first) { first = false; continue } }
    if (lvl(b.t) < 9 && (!nx || nx.t === "raw" || (lvl(nx.t) <= lvl(b.t) && !/\$\s?\d/.test(nx.x)))) { if (/^h[45]$/.test(b.t) && x.length < 90) { flushPrices(); list.push(esc(nice(x))) } continue }
    const pr = /\$\s?\d/.test(x) && !/^\$/.test(x) && x.length < 120 ? priceOf(x) : null;
    if (pr && (b.t === "li" || b.t === "p" || /^h[3-6]$/.test(b.t))) { flushList(); prices.push(pr); continue }
    if (b.t === "li") { flushPrices(); if (!/^\/ \$/.test(x)) list.push(esc(x)); continue }
    flushList(); flushPrices();
    if (b.t === "h1" || b.t === "h2") { flushSec(); html += `<h2 class="c-h2">${esc(nice(x))}</h2>` }
    else if (/^h[3-6]$/.test(b.t)) { flushSec(); sec = { k: nice(x), had: false }; html += `<h3 class="c-h3">${esc(nice(x))}</h3>` }
    else html += `<p>${esc(x)}</p>`;
  }
  flushList(); flushPrices(); flushSec();
  return html;
}
const PAGES = window.PAGES || {};
function pageData(slug) { const n = NEWTX[slug]; return PAGES[slug] || (n ? { title: n.name, desc: n.intro || "", blocks: [{ t: "h1", x: n.name }, ...(n.intro ? [{ t: "p", x: n.intro }] : [])] } : null) }
/* split a page into body / FAQ ("Still Have Questions?") and drop the closing "Schedule your treatment" CTA */
function splitPage(blocks) {
  const end = blocks.findIndex(b => /^Schedule your treatment/i.test(b.x)); const bl = end > 0 ? blocks.slice(0, end) : blocks;
  const q = bl.findIndex(b => /^(Still Have Questions\??|FAQs?|Frequently Asked Questions)$/i.test(b.x.trim()));
  if (q < 0) return { body: bl, faq: [] };
  const faq = []; let cur = null;
  for (const b of bl.slice(q + 1)) { if (/^h[3-6]$/.test(b.t)) { cur = { q: b.x, a: [] }; faq.push(cur) } else if (cur && b.t !== "img") cur.a.push(b.x.replace(/^[●•]\s*/, "")) }
  return { body: bl.slice(0, q), faq: faq.filter(f => f.a.length) };
}
const faqHtml = faq => faq.map(f => `<details class="faq"><summary>${esc(f.q.charAt(0) + (f.q === f.q.toUpperCase() ? f.q.slice(1).toLowerCase() : f.q.slice(1)))}<span>+</span></summary>${f.a.map(a => `<p>${esc(a)}</p>`).join("")}</details>`).join("");
function lead(slug) { const p = pageData(slug); if (!p) return ""; const b = p.blocks.find(b => b.t === "p" && b.x.length > 80); return b ? b.x : p.desc }

/* reveal */
function watch(root = document) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }), { threshold: .12 }); root.querySelectorAll(".fx:not(.in)").forEach(el => io.observe(el)) }
addEventListener("DOMContentLoaded", () => watch());

/* Garoa motion, run after each page has rendered its content */
function wordRise(el) {
  if (!el || el.dataset.split) return; el.dataset.split = 1; let k = 0;
  const wrap = n => { [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const parts = c.textContent.split(/(\s+)/); const f = document.createDocumentFragment();
      parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(p)); return }
        const w = document.createElement("span"); w.className = "w"; w.innerHTML = "<span></span>"; w.firstChild.textContent = p; w.firstChild.style.setProperty("--wd", (k++ * 0.07) + "s"); f.appendChild(w) });
      c.replaceWith(f) }
    else if (c.nodeType === 1 && !c.classList.contains("w")) { const w = document.createElement("span"); w.className = "w"; const s = document.createElement("span"); s.style.setProperty("--wd", (k++ * 0.07) + "s"); c.replaceWith(w); s.appendChild(c); w.appendChild(s) } }) };
  wrap(el);
}
const RV = ".cards>*,.grid>.p,.tier,.four>div,.gc>div,.crow,.split2>*,.duo>div,.sec-label,.mission,.art .body,.feat,.pdp .info,.faqs,.prices";
function reveal(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }), { threshold: .08, rootMargin: "0px 0px -6% 0px" });
  root.querySelectorAll(RV).forEach((el, i) => { if (el.classList.contains("rv") || el.closest(".mnav,.drawer,.sheet")) return; el.classList.add("rv");
    const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0; el.style.setProperty("--rd", (sib % 4) * 80 + "ms"); io.observe(el) });
}
addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".phead h1").forEach(wordRise);
  reveal();
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready")));
  setTimeout(() => document.body.classList.add("ready"), 120);
});

/* a photo per treatment: hers where she has one, Unsplash placeholder otherwise */
const T = "../assets/tx/", K = "../assets/stock/";
const IMG = {
  "laser-treatments/laser-hair-removal": T + "2023_11_laserhairremoval1-1.jpg", "laser-treatments/laser-hair-removal/candela-gentlemax-pro-plus": T + "2023_11_laserhairremoval1-1.jpg",
  "laser-treatments/limelight-ipl-photo-rejuvenation": T + "2023_11_limelight2.jpg",
  "laser-treatments/laser-genesis": T + "2023_11_genesislaser1.jpg", "laser-treatments/2d-skin-rejuvenation": T + "2025_01_Rejuvenation.jpg",
  "laser-treatments/laser-vein-removal": T + "2023_11_laser-vein-removal2.jpg", "laser-treatments/skin-rejuvenation": K + "freckles.jpg",
  "skin-care/cosmelan-peel-depigmenting-melasma-treatment": T + "2024_10_collagen.jpg", "skin-care/skinpen-microneedling": T + "2023_11_SKIN-PAGE-THUMBNAILS-3.jpg",
  "skin-care/bela-md": T + "2024_02_1-17.jpg", "skin-care/facials": T + "2023_11_facials2.jpg", "skin-care/fire-ice-facial": T + "2023_11_fire-ice.jpg",
  "skin-care/chemical-peels": T + "2023_11_chemicalpeels2.jpg", "skin-care/perfect-derma-peel": T + "2023_11_perfect-derma.jpg", "skin-care/afa-peels": T + "2023_11_afa-peels-2.jpg",
  "skin-care/dermaplaning": T + "2023_11_dermaplaning3.jpg", "skin-care/celluma-light-therapy": T + "2023_11_celluma2.jpg", "skin-care/visia-skin-analysis": T + "2023_11_VISIA-SKIN-ANALYSIS-1.jpg",
  "injectables": K + "eye.jpg", "laser-treatments": K + "dropper.jpg", "skin-care": K + "cream-white.jpg"
};
const SITE = window.SITE || { images: {}, prices: {} };
for (const [k, v] of Object.entries(SITE.images)) if (k.startsWith("tx:") && v.src) IMG[k.slice(3)] = v.src; // swapped in /admin
document.querySelectorAll("img[data-slot]").forEach(im => { const v = SITE.images[im.dataset.slot]; if (v && v.src) { im.src = v.src; if (v.alt) im.alt = v.alt } });
/* every other photo can be changed in Studio too. Photos with their own editor carry data-edit (banners "slide:<id>",
   treatments "tx:<slug>") or data-slot (page headers); the rest are keyed by page + original file: "pg:<page>|<file>" */
const photoPage = () => { const m = /([a-z0-9-]+)(?:\.html)?$/.exec(location.pathname.replace(/\/+$/, "")), n = window.SUB_TX ? "treatment" : m && !/^(pages|w|web|site|studio)$/.test(m[1]) ? m[1] : "index", q = window.SUB_TX || new URLSearchParams(location.search).get("p"); return n + (q ? ":" + q : "") };
const photoFile = src => { const m = /\/assets\/([^?#]+)/.exec(src || ""); if (!m) return ""; let f = decodeURIComponent(m[1]); if (!f.includes("/")) f = f.replace(/--/g, "/"); return /^(shop-clean|products?)\//.test(f) ? "" : f }; // the theme flattens assets/tx/a.jpg to tx--a.jpg
const photoKey = im => { if (im.dataset.edit) return im.dataset.edit; if (im.dataset.slot) return im.dataset.slot; if (im.closest("[data-noedit]")) return ""; if (!("orig" in im.dataset)) im.dataset.orig = photoFile(im.src); return im.dataset.orig ? "pg:" + photoPage() + "|" + im.dataset.orig : "" };
const applyPhotos = root => (root.matches && root.matches("img") ? [root] : [...(root.querySelectorAll ? root.querySelectorAll("img") : [])]).forEach(im => { if (im.dataset.edit || im.dataset.slot) return; const k = photoKey(im), v = k && SITE.images[k]; if (v && v.src && im.getAttribute("src") !== v.src) { im.src = v.src; if (v.alt) im.alt = v.alt } });
applyPhotos(document);
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && applyPhotos(n)))).observe(document.documentElement, { childList: true, subtree: true });
/* text Cherine rewrote in Studio · Edit on page. A piece of text is named by its page and its original wording
   (header and footer text by its wording alone, so a change there shows on every page). */
const TXT_BLOCK = "h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,dt,dd,td,th,label,a,button,summary";
const TXT_SKIP = "script,style,noscript,textarea,select,option,input,svg,[data-noedit],[contenteditable=true],.cursor,.se-btn,.se-bar,#slides,#bars,#intro,#bagBtn";
const txtNorm = t => String(t || "").replace(/\s+/g, " ").trim();
const txtHash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) };
const TXT_ORIG = new WeakMap();
const TXT_INNER = TXT_BLOCK.replace(/,?\b(a|button|label)\b/g, "") + ",img,div,section,ul,ol,table,form,figure";
const txtOk = o => { if (!o || o === document.body || o === document.documentElement || o.closest(TXT_SKIP)) return false; if (TXT_ORIG.has(o)) return true;
  const t = txtNorm(o.textContent); if (!t || t.length > 1200 || o.querySelector(TXT_INNER)) return false; TXT_ORIG.set(o, { text: t, html: o.innerHTML }); return true };
const textOwner = el => { if (!el || el.nodeType !== 1 || el.closest(TXT_SKIP)) return null; const b = el.closest(TXT_BLOCK); return txtOk(b) ? b : txtOk(el) ? el : null };
const textKey = o => { const r = TXT_ORIG.get(o); return r ? "t:" + (o.closest("header,footer,.fine,.mnav,.nl") ? "*" : photoPage()) + "|" + txtHash(r.text) : "" };
const TXT_OK = { EM: 1, I: 1, B: 1, STRONG: 1, BR: 1, A: 1, SPAN: 1, U: 1, SMALL: 1 };
const cleanText = html => { const d = document.createElement("template"); d.innerHTML = String(html || ""); const walk = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) return; if (c.nodeType !== 1 || !TXT_OK[c.tagName]) { if (c.nodeType === 1 && /^(DIV|P)$/.test(c.tagName)) { walk(c); c.replaceWith(...(c.previousSibling ? [document.createElement("br")] : []), ...c.childNodes) } else c.remove(); return }
  for (const at of [...c.attributes]) if (!(at.name === "class" || (c.tagName === "A" && at.name === "href" && /^(https?:|tel:|mailto:|[a-z0-9./?#=&%-]+$)/i.test(at.value)) || (c.tagName === "A" && /^(target|rel)$/.test(at.name)))) c.removeAttribute(at.name); walk(c) }) }; walk(d.content); return d.innerHTML.replace(/(<br>)+$/, "").trim() };
/* lines she typed as "• item" show as a real bulleted list, and a line ending in ":" right before them as its heading (the text itself is unchanged) */
const fmtList = html => { const L = String(html).split(/<br\s*\/?>/i); if (!L.some(l => /^\s*[•●▪]/.test(l))) return html;
  const out = []; L.forEach((l, i) => { const t = l.trim(), nx = (L.slice(i + 1).find(x => x.trim()) || "").trim();
    if (/^[•●▪]/.test(t)) out.push(`<span class="t-li">${t}</span>`);
    else if (!t) { if (!/^[•●▪]/.test(nx) && out.length && !/t-li|t-lh/.test(out[out.length - 1])) out.push("<br>") }
    else if (/:\s*$/.test(t) && /^[•●▪]/.test(nx)) out.push(`<b class="t-lh">${t}</b>`);
    else { if (out.length && !/^<(span|b) class="t-l/.test(out[out.length - 1]) && out[out.length - 1] !== "<br>") out.push("<br>"); out.push(t) } });
  return out.join("") };
const applyTexts = root => { const T = SITE.texts || {}; if (!Object.keys(T).length || !root.querySelectorAll) return; const seen = new Set();
  [root, ...root.querySelectorAll("*")].forEach(el => { if (el.nodeType !== 1 || ![...el.childNodes].some(c => c.nodeType === 3 && c.nodeValue.trim())) return; const o = textOwner(el); if (!o || seen.has(o)) return; seen.add(o);
    const v = T[textKey(o)]; if (v && v.to != null && txtNorm(v.from) === TXT_ORIG.get(o).text && o.dataset.tdone !== "1") { o.innerHTML = fmtList(cleanText(v.to)); o.classList.toggle("t-empty", !o.textContent.trim()); o.dataset.tdone = "1" } }) };
applyTexts(document.body);
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 ? applyTexts(n) : n.nodeType === 3 && n.parentElement && applyTexts(n.parentElement)))).observe(document.documentElement, { childList: true, subtree: true }); /* text set by a page script (banner leads) too */
for (const t of Object.values(NEWTX)) if (t.image && !IMG[t.slug]) IMG[t.slug] = IMG[t.image] || t.image; // image = the treatment whose photo it borrows
const NAME = { ...Object.fromEntries(Object.values(NEWTX).map(t => [t.slug, t.name])), ...Object.fromEntries(Object.values(TX).flat()) };
const nameOf = slug => NAME[slug] || (PAGES[slug] ? PAGES[slug].title.split(/[|·–-]/)[0].trim() : slug);

window.S = { fmtList, photoKey, photoPage, applyPhotos, textOwner, textKey, cleanText, txtOrig: o => TXT_ORIG.get(o), $, $$, esc, money, TX, txUrl, IMG, nameOf, VAGARO, VAGARO_LINKS, SQUARE_MAGGIE, PRODUCTS, PBY, pimg, pcard, addToBag, renderBlocks, splitPage, faqHtml, pageData, lead, watch, reveal, wordRise };
})();

/* ===== dot cursor: a small gold dot that grows into a ring over anything clickable,
   and into a labelled disc over [data-cursor] areas (View, Drag, Explore). Mouse only. ===== */
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("has-cursor");
  const c = document.createElement("div"); c.className = "cursor"; c.innerHTML = "<span></span>"; document.body.appendChild(c);
  const label = c.firstChild;
  let x = -100, y = -100, cx = -100, cy = -100, shown = false;
  const CLICK = "a,button,[role=button],[role=tab],label,summary,select,.chip,[data-add]";
  const AUTO = { ".p .st,.cards .ph,.feat .ph,.h-float .f": "View", ".sh-img.ba": "Drag" };
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY; if (!shown) { cx = x; cy = y; shown = true; c.classList.add("on") }
    const t = e.target;
    const text = t.closest && t.closest("input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable]");
    let lab = ""; const dc = t.closest && t.closest("[data-cursor]");
    if (dc) lab = dc.dataset.cursor; else for (const k in AUTO) { if (t.closest && t.closest(k)) { lab = AUTO[k]; break } }
    c.classList.toggle("text", !!text);
    c.classList.toggle("label", !!lab && !text); if (lab) label.textContent = lab;
    c.classList.toggle("hover", !lab && !text && !!(t.closest && t.closest(CLICK)));
  }, { passive: true });
  document.addEventListener("mouseleave", () => { c.classList.remove("on"); shown = false });
  addEventListener("pointerdown", () => c.classList.add("down")); addEventListener("pointerup", () => c.classList.remove("down"));
  (function loop() { cx += (x - cx) * .22; cy += (y - cy) * .22; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop) })();
})();

/* newsletter form */
(function () {
  const f = document.getElementById("nlF"); if (!f) return;
  const NL_TEXT = f.querySelector(".nl-ck span").textContent, e = document.getElementById("nlE"), m = document.getElementById("nlM");
  f.addEventListener("submit", ev => {
    ev.preventDefault();
    const em = e.value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { m.textContent = "Please enter a valid email."; e.focus(); return }
    let l = []; try { l = JSON.parse(localStorage.getItem("sublime.subscribers") || "[]") } catch {}
    const p = location.pathname.split("/").pop(), q = window.SUB_TX || new URLSearchParams(location.search).get("p") || "";
    const tags = ["Offers"].concat(/laser/.test(q) ? ["Laser"] : /facial|peel|bela|hydra/.test(q) ? ["Facials & peels"] : /inject/.test(q) ? ["Injectables"] : /shop|product/.test(p) ? ["Skin care products"] : []);
    const ex = l.find(x => x.email === em);
    if (ex && ex.status === "subscribed") { m.textContent = "You're already on the list. Thank you!"; return }
    if (ex) { ex.status = "subscribed"; ex.unsubAt = null; ex.at = Date.now(); ex.text = NL_TEXT }
    else l.unshift({ id: "s" + Math.random().toString(36).slice(2, 8), email: em, tags, source: "Website form", page: p + (q ? "?p=" + q : ""), type: "express", text: NL_TEXT, at: Date.now(), status: "subscribed" });
    try { localStorage.setItem("sublime.subscribers", JSON.stringify(l)) } catch {}
    if (window.track) track("newsletter_signup"); // event name only, never the address
    f.innerHTML = `<p class="nl-done">Thank you. You're on the list.</p>`;
  });
})();
