/* Garoa-style concern finder: a draggable row of concerns + a slide-up sheet. Used on home and Skin concerns. */
(function(){const crow=document.getElementById("crow");if(!crow)return;crow.dataset.cursor="Explore";
const {esc,money,PBY,pimg,txUrl,nameOf}=S;const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
/* ---------- concerns (her Skin Concerns copy + her photos + real before/afters) ---------- */
const BA={cosmelan:{d:"x",b:0},laserhair:{d:"y",b:1},vein:{d:"y",b:0},diamondglow:{d:"y",b:0}};
const half=(k,w)=>{const L=BA[k],i=w==="b"?L.b:1-L.b;return L.d==="x"?`background:url(../assets/ba-${k}.jpg) ${i*100}% 50%/200% 100%`:`background:url(../assets/ba-${k}.jpg) 50% ${i*100}%/100% 200%`};
const CI="../assets/concerns/";
const CON=[
 {k:"Pigmentation",img:CI+"SKIN-CONDITIONS-HYPERPIGMENTATION-uai-1032x1032-1.jpg",ba:"cosmelan",cap:"Cosmelan Peel · 6 weeks after one treatment",what:"Dark spots, melasma and uneven tone.",tx:["skin-care/cosmelan-peel-depigmenting-melasma-treatment","laser-treatments/limelight-ipl-photo-rejuvenation"],p:["014600000025","is-clinical-brightening-serum"]},
 {k:"Acne",img:CI+"SKIN-CONDITIONS-ACNE-uai-1032x1032-1.jpg",what:"Breakouts, blackheads and whiteheads, at any age.",tx:["skin-care/afa-peels","skin-care/celluma-light-therapy"],p:["afa-acne-care","is-clinical-active-serum"]},
 {k:"Scarring",img:CI+"SKIN-CONDITIONS-SCARRING-1-uai-1032x1032-1.jpg",ba:"diamondglow",cap:"Diamond Glow · 4 treatments with home care",what:"Acne scars and rough texture that linger.",tx:["skin-care/skinpen-microneedling","laser-treatments/laser-genesis"],p:["is-clinical-active-serum","is-clinical-sheald-recovery-balm"]},
 {k:"Rosacea",img:CI+"SKIN-CONDITIONS-ROSACEA-uai-1032x1032-1.jpg",ba:"vein",cap:"Laser vein removal · after 1 treatment",what:"Redness and visible vessels on the face.",tx:["laser-treatments/2d-skin-rejuvenation","laser-treatments/laser-vein-removal"],p:["1351474104","is-clinical-sheald-recovery-balm"]},
 {k:"Fine lines",img:CI+"SKIN-CONDITIONS-FINE-LINES-uai-1032x1032-1.jpg",what:"Lines and wrinkles from time, sun and genetics.",tx:["laser-treatments/laser-genesis","skin-care/skinpen-microneedling"],p:["is-clinical-youth-serum","5464171792"]},
 {k:"Unwanted hair",img:CI+"skinconcerns.laserremoval.jpg",ba:"laserhair",cap:"Laser hair removal · after 5 sessions",what:"The endless cycle of shaving and waxing.",tx:["laser-treatments/laser-hair-removal"],p:["is-clinical-sheald-recovery-balm","is-clinical-eclipse-spf-50-translucent"]},
 {k:"Large pores",img:CI+"SKIN-CONDITIONS-LARGE-PORES-uai-1032x1032-1.jpg",what:"Pores that make skin look uneven.",tx:["skin-care/dermaplaning","skin-care/bela-md"],p:["is-clinical-cleansing-complex","is-clinical-active-serum"]},
 {k:"Sun damage",img:CI+"SKIN-CONDITIONS-SUNDAMAGE-uai-1032x1032-1.jpg",what:"Sun spots and uneven tone from UV.",tx:["laser-treatments/limelight-ipl-photo-rejuvenation","skin-care/cosmelan-peel-depigmenting-melasma-treatment"],p:["colorescience-sunforgettable®-total-protection™face-shield-spf-50-original","5464171792"]}
];
crow.innerHTML=CON.map((c,i)=>`<button class="cc" data-i="${i}"><span class="im"><img loading="lazy" src="${c.img}" alt=""></span><span class="nm"><small>0${i+1}</small>${c.k}</span></button>`).join("");

/* drag to scroll, with inertia; a click (no drag) opens the sheet */
let down=false,sx=0,sl=0,moved=0,vx=0,lastX=0,raf;
crow.addEventListener("pointerdown",e=>{moved=0;if(e.pointerType!=="mouse")return;down=true;sx=lastX=e.clientX;sl=crow.scrollLeft;cancelAnimationFrame(raf);crow.classList.add("drag")});
addEventListener("pointermove",e=>{if(!down)return;const dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));vx=e.clientX-lastX;lastX=e.clientX;crow.scrollLeft=sl-dx});
addEventListener("pointerup",()=>{if(!down)return;down=false;crow.classList.remove("drag");const glide=()=>{crow.scrollLeft-=vx;vx*=.93;if(Math.abs(vx)>.5)raf=requestAnimationFrame(glide)};glide()});
crow.addEventListener("click",e=>{const b=e.target.closest(".cc");if(!b||moved>6)return;openSheet(+b.dataset.i)});

/* cursor ring that says Explore over the row (mouse only) */
const ring=document.getElementById("ring");let rx=0,ry=0,tx=0,ty=0;
if(matchMedia("(hover:hover)").matches){
  crow.addEventListener("pointerenter",()=>ring.classList.add("on"));crow.addEventListener("pointerleave",()=>ring.classList.remove("on"));
  addEventListener("pointermove",e=>{tx=e.clientX;ty=e.clientY});
  (function loop(){rx+=(tx-rx)*.2;ry+=(ty-ry)*.2;ring.style.transform=`translate(${rx}px,${ry}px) translate(-50%,-50%)`;requestAnimationFrame(loop)/* reveal the row */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll(".h-row .row-h,.cc").forEach((el,i)=>{el.style.setProperty("--d",(i%4)*90+"ms");io.observe(el)});
})();
  crow.addEventListener("pointerdown",()=>ring.classList.add("press"));addEventListener("pointerup",()=>ring.classList.remove("press"));
}

/* the sheet: before/after you can drag, two treatments, two products, book */
const sheet=document.getElementById("sheet"),scrim=document.getElementById("shScrim"),shImg=document.getElementById("shImg"),shTx=document.getElementById("shTx");
function openSheet(i){const c=CON[i];
  shImg.className="sh-img"+(c.ba?" ba":"");
  shImg.innerHTML=c.ba?`<div class="b" style="${half(c.ba,"b")}"></div><div class="a" style="${half(c.ba,"a")}"></div><span class="hd"></span><span class="t l">Before</span><span class="t r">After</span><span class="cap">Real client · ${c.cap}</span>`
    :`<div class="b" style="background:url(${c.img}) center/cover"></div>`;
  const ps=c.p.map(h=>PBY[h]).filter(Boolean);
  shTx.innerHTML=`<span class="eyebrow">0${i+1} · Skin concern</span><h3>${c.k}</h3><p>${c.what}</p>
   <span class="eyebrow">How we treat it</span><div class="links">${c.tx.map(s=>`<a href="${txUrl(s)}">${esc(nameOf(s))}<span>→</span></a>`).join("")}</div>
   <span class="eyebrow">At home</span><div class="prods">${ps.map(p=>`<a href="product.html?p=${encodeURIComponent(p.h)}"><span class="pi"><img src="${pimg(p)}" alt=""></span><span><b>${esc(p.t.replace(/^(iS Clinical|Colorescience:?)\s/,""))}</b><small>${money(p.price)}</small></span><button class="plus" data-add="${esc(p.h)}" aria-label="Add to bag">+</button></a>`).join("")}</div>
   <a class="pill" href="book.html?t=${encodeURIComponent(c.tx[0])}#consult">Book a free consultation</a>`;
  sheet.classList.add("on");scrim.classList.add("on");sheet.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";
  if(c.ba&&!reduce){shImg.style.setProperty("--x","85%");setTimeout(()=>shImg.style.setProperty("--x","50%"),450)}else shImg.style.setProperty("--x","50%");
  setTimeout(()=>document.getElementById("shX").focus(),50)}
function closeSheet(){sheet.classList.remove("on");scrim.classList.remove("on");sheet.setAttribute("aria-hidden","true");document.body.style.overflow=""}
document.getElementById("shX").onclick=closeSheet;scrim.onclick=closeSheet;addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
let bad=false;const setX=e=>{const r=shImg.getBoundingClientRect();shImg.style.setProperty("--x",Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100))+"%")};
shImg.addEventListener("pointerdown",e=>{if(!shImg.classList.contains("ba"))return;bad=true;shImg.classList.add("live");shImg.setPointerCapture(e.pointerId);setX(e)});
shImg.addEventListener("pointermove",e=>{if(bad)setX(e)});["pointerup","pointercancel"].forEach(ev=>shImg.addEventListener(ev,()=>{bad=false;shImg.classList.remove("live")}));

/* reveal the row */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll(".h-row .row-h,.cc").forEach((el,i)=>{el.style.setProperty("--d",(i%4)*90+"ms");io.observe(el)});
})();
