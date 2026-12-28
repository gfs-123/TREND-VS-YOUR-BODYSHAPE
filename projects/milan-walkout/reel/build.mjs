// Builds index.html and compositions/*.html for the Milan walk-out reel from the data below.
// Run: node build.mjs   (then: npx hyperframes check / preview / render)
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const W = 1080, H = 1920;
const GOLD = "#B99042", INK = "#111111", CREAM = "#F6F1E7";

// Image sizes, read once so the layout keeps every photo's own proportions.
function size(p) {
  const out = execFileSync("python3", ["-c", `from PIL import Image;i=Image.open(${JSON.stringify(p)});print(i.width,i.height)`]).toString().trim().split(" ");
  return { w: +out[0], h: +out[1] };
}

// ---------------------------------------------------------------- data
// bg: the Milan backdrop behind the book (swap for a Duomo photo in assets/img/ when you have one)
// the edition line under the masthead, e.g. EDITION="PARIS EDITION" node build.mjs
const EDITION = process.env.EDITION || "MILAN EDITION";
const LOOKS = [
  {
    n: "01", stock: "bg-duomo.jpg", wear: { piece: 2 }, title: "Cream suit & silk scarf", sub: "the power suit, softened", note: ["cream on cream,", "a touch of gold"],
    kicker: "THE WHITE SUIT", head: ["SHOP", "THE LOOK"], waist: 0.47,
    hero: { src: "l1-reiss-blazer.jpg", brand: "REISS", name: "The white tailored blazer", price: "" },
    small: [
      { src: "l1-head-scarf.png", label: "silk head scarf" },
      { src: "l1-burgundy-bag.png", label: "burgundy bag" },
      { src: "l1-capponi-suit.png", label: "evening: Chiara Capponi" },
    ],
    hand: "wear it white, then make it evening",
  },
  {
    n: "02", title: "Black tailoring & fedora", sub: "all black, with a gold chain", note: ["gold chain =", "instant waist"],
    kicker: "THE DETAILS", head: ["THE", "DETAILS"], waist: 0.44, step: 1.38, fade: [92, 100],
    video: { src: "look2-walk-cut.webm", last: "look2-cut-last.png", dur: 1.7, rate: 0.7 },
    // the clean product cut-out flies onto the bag she carries (box: where it sits in the last frame of the clip, photo px)
    wear: { piece: 2, src: "l2-acc-tight.png", box: [438, 800, 556, 1036], merge: true },
    grid: [
      { src: "l2-fedora.png", label: "black fedora" },
      { src: "l2-chain-belt.png", label: "gold chain belt" },
      { src: "l2-scarf-bag.png", label: "scarf-handle bag" },
      { src: "l2-lace-hem.png", label: "lace-trim hem" },
    ],
    hand: "small details, big impact",
  },
  {
    n: "03", stock: "bg-duomo.jpg", fade: [93, 100], wear: { piece: 2 }, title: "Camel coat & lace skirt", sub: "warm neutrals, a pop of colour", note: ["lace hem", "+ tall boots"],
    kicker: "THE DETAILS", head: ["SHOP", "THE LOOK"], waist: 0.42,
    hero: { src: "l3-dior-bow.png", brand: "DIOR", name: "Pochette Dior Bow · Buttercup", price: "€1,900" },
    small: [
      { src: "l3-silk-scarf.png", label: "silk scarf" },
      { src: "l3-yellow-bag.png", label: "top-handle bag" },
      { src: "l3-yellow-boots.png", label: "suede boots" },
    ],
    hand: "or try it in buttercup",
  },
  {
    n: "04", wear: { piece: 0 }, title: "Embroidered denim", sub: "denim, dressed up", note: ["match your bag", "to your boots"],
    kicker: "THE ACCESSORY", head: ["SHOP", "THE LOOK"], waist: 0.45,
    hero: { src: "l4-dior-bow.png", brand: "DIOR", name: "Pochette Dior Bow · Buttercup", price: "€1,900" },
    small: [
      { src: "l4-paisley-scarf.png", label: "paisley scarf" },
      { src: "l4-yellow-boots.png", label: "buttercup boots" },
    ],
    hand: "buttercup, just like my clutch",
  },
].map((l, i) => ({ ...l, i: i + 1, photo: size(`assets/img/look${i + 1}.png`) }));
// the photo of her fully dressed (intro and shop pages); the walk-out photo has the worn accessory painted out by unwear.py
const dressed = (L, cut = false) => {
  const f = `look${L.i}${cut ? "-cut" : ""}-dressed.png`;
  return existsSync(`assets/img/${f}`) ? f : `look${L.i}${cut ? "-cut" : ""}.png`;
};

// BG=galleria (default): the faded Galleria from each look's own photo behind every page.
// BG=stock: the Duomo behind the intro, looks with a `stock` backdrop and the shop page.
const BG = process.env.BG || "galleria";
const pickBg = (L) => (BG === "stock" && L.stock ? L.stock : `bg-look${L.i}.jpg`);
const T = { intro: 3.2, look: 6.2, shop: 5.2, logo: 2.4 };

// ---------------------------------------------------------------- book geometry
const BOOK = { x: 40, y: 300, w: 1000, h: 1260 };
const PAGE = BOOK.w / 2;
const LCX = BOOK.x + PAGE / 2, RCX = BOOK.x + PAGE + PAGE / 2;
const FRAME_TOP = 392, FRAME_H = 880, BORDER = 10;

const css = `
  @font-face { font-family: "Caveat"; src: url("assets/fonts/caveat-600.woff2") format("woff2"); font-weight: 600; }
  #root { position: absolute; inset: 0; overflow: hidden; background: ${CREAM}; font-family: "Montserrat", sans-serif; color: ${INK}; }
  .abs { position: absolute; }
  .bg { position: absolute; inset: -40px; width: ${W + 80}px; height: ${H + 80}px; object-fit: cover; }
  .wash { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(246,241,231,0.55) 0%, rgba(246,241,231,0.08) 18%, rgba(246,241,231,0.0) 70%, rgba(246,241,231,0.6) 100%); }
  .book { position: absolute; left: ${BOOK.x}px; top: ${BOOK.y}px; width: ${BOOK.w}px; height: ${BOOK.h}px;
          box-shadow: 0 40px 80px rgba(40,28,10,0.35), 0 8px 18px rgba(40,28,10,0.25); }
  .page { position: absolute; top: 0; width: ${PAGE}px; height: ${BOOK.h}px; background: url("assets/img/paper.jpg") center/cover; overflow: hidden; }
  .page.l { left: 0; } .page.r { left: ${PAGE}px; }
  .gutter { position: absolute; left: ${PAGE - 60}px; top: 0; width: 120px; height: ${BOOK.h}px;
            background: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(60,40,15,0.16) 45%, rgba(40,25,10,0.32) 50%, rgba(60,40,15,0.14) 55%, rgba(0,0,0,0) 100%); }
  .edges { position: absolute; left: 6px; top: ${BOOK.h}px; width: ${BOOK.w - 12}px; height: 14px;
           background: repeating-linear-gradient(180deg, #e9e1d0 0 3px, #d8ccb4 3px 4px); border-radius: 0 0 6px 6px; }
  .kicker { font-family: "Montserrat"; font-weight: 600; font-size: 19px; letter-spacing: 0.3em; color: ${GOLD}; text-align: center; white-space: nowrap; }
  .head { font-family: "Playfair Display"; font-weight: 400; font-size: 60px; line-height: 1.02; text-align: center; color: ${INK}; letter-spacing: 0.01em; }
  .rule { height: 2px; background: ${GOLD}; }
  .title { font-family: "Playfair Display"; font-size: 34px; text-align: center; white-space: nowrap; }
  .sub { font-family: "Playfair Display"; font-style: italic; font-size: 24px; color: ${GOLD}; text-align: center; white-space: nowrap; }
  .hand { font-family: "Caveat"; font-weight: 600; color: ${INK}; text-align: center; white-space: nowrap; }
  .polar { position: absolute; background: #fff; padding: 9px; box-shadow: 0 10px 22px rgba(40,28,10,0.22), 0 2px 4px rgba(40,28,10,0.15); }
  .polar img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .note { position: absolute; background: #FBF8F1; padding: 12px 20px; box-shadow: 0 6px 14px rgba(40,28,10,0.25);
          font-family: "Caveat"; font-weight: 600; font-size: 33px; line-height: 1.05; text-align: center; white-space: nowrap; }
  .sheet { position: absolute; top: ${BOOK.y}px; height: ${BOOK.h}px; width: ${PAGE}px; background: url("assets/img/paper.jpg") center/cover; }
  .sheet-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(40,25,10,0.25), rgba(40,25,10,0) 40%); }
`;

const scene = (id, dur, body, script, vars = "") => `<!doctype html>
<html${vars}>
<body>
<template>
  <style>${css}</style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" data-start="0" data-duration="${dur}">
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${script}
    window.__timelines["${id}"] = tl;
  </script>
</template>
</body>
</html>
`;

const bookShell = (p, bg, leftInner, rightInner) => `
    <img id="${p}-bg" class="bg" src="assets/img/${bg}" alt="Milan backdrop" />
    <div class="wash"></div>
    <div id="${p}-book" class="book">
      <div class="edges"></div>
      <div class="page l">${leftInner}</div>
      <div class="page r">${rightInner}</div>
      <div class="gutter"></div>
    </div>
    <!-- the magazine's masthead: Global Fashion Stylist news (her head may cross it, like a cover) -->
    <div id="${p}-mast" class="abs" style="left:${BOOK.x}px;width:${BOOK.w}px;top:${BOOK.y - 104}px;z-index:8;text-align:center">
      <div style="font-family:'Playfair Display';font-weight:700;font-size:54px;letter-spacing:6px;line-height:1;color:#111111">GLOBAL FASHION STYLIST</div>
      <div style="margin:10px auto 0;width:760px;border-top:2px solid ${GOLD};padding-top:8px;font-family:'Montserrat';font-weight:600;font-size:17px;letter-spacing:9px;color:#111111">FASHION NEWS · ${EDITION}</div>
    </div>`;

// a page that flips from the right page over to the left, used to open every look
const flipSheet = (p) => `
    <div id="${p}-sheet" class="sheet" style="left:${BOOK.x + PAGE}px; z-index: 40;"><div class="sheet-shade"></div></div>`;
const flipScript = (p) => `
    tl.fromTo("#${p}-sheet", { rotationY: 0, transformOrigin: "0% 50%", transformPerspective: 2200, opacity: 1 },
      { rotationY: -178, duration: 0.62, ease: "power2.inOut" }, 0);
    tl.fromTo("#${p}-sheet", { opacity: 1 }, { opacity: 0, duration: 0.12, ease: "none" }, 0.6);`;

// ---------------------------------------------------------------- look scene
function lookScene(L) {
  const p = `l${L.i}`;
  const ratio = L.photo.w / L.photo.h;
  const FH = Math.round(Math.min(FRAME_H, 420 / ratio));
  const fw = Math.round(FH * ratio) + BORDER * 2, fh = FH + BORDER * 2;
  const fx = Math.round(LCX - fw / 2), fy = FRAME_TOP;
  const iw = fw - BORDER * 2, ih = FH;
  const S = L.step || 1.72, dx = 52;               // how far she steps out
  const bottom = fy + BORDER + ih;
  const topAfter = bottom - ih * S;
  const cx = Math.round(LCX + dx), cy = Math.round(topAfter + ih * S * L.waist);
  const boxes = {};  // inner photo box of each piece on the right page, for the accessory that lifts off it

  const left = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:34px">WINTER IN MILAN · LOOK ${L.n}</div>
        <div class="title abs" id="${p}-title" style="left:0;width:${PAGE}px;top:${fy + fh + 26 - BOOK.y}px">${L.title}</div>
        <div class="sub abs" id="${p}-sub" style="left:0;width:${PAGE}px;top:${fy + fh + 74 - BOOK.y}px">${L.sub}</div>`;

  // right page
  let pieces = "", pieceIds = [];
  const top0 = BOOK.y + 250;
  if (L.grid) {
    const s = 196, gap = 34, x0 = RCX - s - gap / 2;
    L.grid.forEach((g, k) => {
      const x = x0 + (k % 2) * (s + gap), y = top0 + 30 + Math.floor(k / 2) * (s + 92);
      boxes[k] = { x: x + 9, y: y + 9, w: s - 18, h: s - 18 };
      pieces += `
    <div id="${p}-pc${k}" class="polar" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;z-index:12"><img id="${p}-pi${k}" src="assets/img/${g.src}" alt="${g.label}"/></div>
    <div id="${p}-pl${k}" class="hand abs" style="left:${x - 20}px;top:${y + s + 14}px;width:${s + 40}px;font-size:31px;z-index:12">${g.label}</div>`;
      pieceIds.push(k);
    });
  } else {
    const hs = size(`assets/img/${L.hero.src}`);
    let hw = 330, hh = Math.round(hw * hs.h / hs.w);
    if (hh > 360) { hh = 360; hw = Math.round(hh * hs.w / hs.h); }
    const hx = Math.round(RCX - hw / 2), hy = top0;
    boxes[0] = { x: hx + 9, y: hy + 9, w: hw - 18, h: hh - 18 };
    pieces += `
    <div id="${p}-pc0" class="polar" style="left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px;z-index:12"><img id="${p}-pi0" src="assets/img/${L.hero.src}" alt="${L.hero.name}" style="object-fit:contain;background:#fff"/></div>
    <div id="${p}-brand" class="abs" style="left:${BOOK.x + PAGE}px;width:${PAGE}px;top:${hy + hh + 34}px;text-align:center;z-index:12">
      <div class="kicker" style="font-size:18px">${L.hero.brand}</div>
      <div style="font-family:'Playfair Display';font-size:25px;margin-top:6px">${L.hero.name}</div>
      ${L.hero.price ? `<div style="font-family:'Playfair Display';font-size:22px;margin-top:2px">${L.hero.price}</div>` : ""}
    </div>`;
    pieceIds.push(0);
    const n = L.small.length, s = n === 3 ? 136 : 186, gap = n === 3 ? 22 : 40;
    const rowW = n * s + (n - 1) * gap, x0 = Math.round(RCX - rowW / 2);
    const y = hy + hh + (L.hero.price ? 150 : 124);
    L.small.forEach((g, k) => {
      const x = x0 + k * (s + gap);
      boxes[k + 1] = { x: x + 9, y: y + 9, w: s - 18, h: Math.round(s * 1.18) - 18 };
      pieces += `
    <div id="${p}-pc${k + 1}" class="polar" style="left:${x}px;top:${y}px;width:${s}px;height:${Math.round(s * 1.18)}px;z-index:12"><img id="${p}-pi${k + 1}" src="assets/img/${g.src}" alt="${g.label}"/></div>
    <div id="${p}-pl${k + 1}" class="hand abs" style="left:${x - 30}px;top:${y + Math.round(s * 1.18) + 22}px;width:${s + 60}px;font-size:${n === 3 ? 26 : 30}px;z-index:12;white-space:normal;line-height:0.95">${g.label}</div>`;
      pieceIds.push(k + 1);
    });
  }
  const right = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:34px">${L.kicker}</div>
        <div class="head abs" style="left:0;width:${PAGE}px;top:76px">${L.head[0]}<br/>${L.head[1]}</div>
        <div class="rule abs" style="left:${PAGE / 2 - 80}px;width:160px;top:214px"></div>`;

  const handY = BOOK.y + BOOK.h - 150;
  const tWalk = 1.0;
  // the accessory that comes to life: it lifts off its photo on the right page and floats beside her
  const A = L.acc, bx = A && boxes[A.piece];
  const tAcc = tWalk + 1.95;
  let accMarkup = "", accScript = "";
  if (A) {
    const lift = A.lift || 1.6;
    const cy0 = bx.y + bx.h / 2, half = bx.h * lift / 2;
    const cyT = Math.max(BOOK.y + 250 + half, Math.min(BOOK.y + BOOK.h - 170 - half, cy0 - 30));
    const dx2 = Math.round(RCX - (bx.x + bx.w / 2)), dy2 = Math.round(cyT - cy0);
    accMarkup = `
    <div id="${p}-veil" class="abs" style="left:${BOOK.x + PAGE}px;top:${BOOK.y + 240}px;width:${PAGE}px;height:${BOOK.h - 240}px;z-index:20;background:rgba(243,237,225,0.82)"></div>
    <div id="${p}-acc" class="abs" style="left:${bx.x}px;top:${bx.y}px;width:${bx.w}px;height:${bx.h}px;z-index:36">
      <img src="assets/img/${A.src}" alt="" style="width:100%;height:100%;object-fit:${A.fit};display:block;filter: drop-shadow(0 26px 22px rgba(30,20,8,0.38));"/>
    </div>`;
    const tBack = T.look - 0.85;
    accScript = `
    // the accessory comes to life: it lifts out of its photo, turns in the air above the page, then settles back
    tl.fromTo("#${p}-acc", { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${tAcc.toFixed(2)});
    tl.fromTo("#${p}-pi${A.piece}", { opacity: 1 }, { opacity: 0.12, duration: 0.3, immediateRender: false }, ${tAcc.toFixed(2)});
    tl.fromTo("#${p}-veil", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.out" }, ${tAcc.toFixed(2)});
    tl.fromTo("#${p}-veil", { opacity: 1 }, { opacity: 0, duration: 0.4, ease: "power1.in", immediateRender: false }, ${(T.look - 0.85).toFixed(2)});
    tl.fromTo("#${p}-acc", { scale: 1, x: 0, y: 0, rotation: 0, transformOrigin: "50% 50%" },
      { scale: ${lift}, x: ${dx2}, y: ${dy2}, rotation: -5, duration: 0.7, ease: "back.out(1.4)" }, ${tAcc.toFixed(2)});
    tl.fromTo("#${p}-acc", { rotationY: 0, transformPerspective: 1100 }, { keyframes: [{ rotationY: -28, duration: 0.6 }, { rotationY: 22, duration: 0.7 }, { rotationY: 0, duration: 0.5 }], ease: "sine.inOut" }, ${(tAcc + 0.15).toFixed(2)});
    tl.fromTo("#${p}-acc", { y: ${dy2} }, { keyframes: [{ y: ${dy2 - 14}, duration: 0.45 }, { y: ${dy2 + 2}, duration: 0.45 }, { y: ${dy2 - 8}, duration: 0.3 }], ease: "sine.inOut", immediateRender: false }, ${(tAcc + 0.7).toFixed(2)});
    tl.fromTo("#${p}-acc", { scale: ${lift}, x: ${dx2}, y: ${dy2 - 8}, rotation: -5 }, { scale: 1, x: 0, y: 0, rotation: 0, duration: 0.45, ease: "power2.in", immediateRender: false }, ${tBack.toFixed(2)});
    tl.fromTo("#${p}-pi${A.piece}", { opacity: 0.12 }, { opacity: 1, duration: 0.05, immediateRender: false }, ${(tBack + 0.43).toFixed(2)});
    tl.fromTo("#${p}-acc", { opacity: 1 }, { opacity: 0, duration: 0.05, immediateRender: false }, ${(tBack + 0.45).toFixed(2)});`;
  }
  // the accessory she wears flies off its photo on the right page and onto her (made by unwear.py)
  const Wr = L.wear, wb = Wr && boxes[Wr.piece];
  if (Wr) {
    const J = Wr.box ? { box: Wr.box, w: L.photo.w, h: L.photo.h } : JSON.parse(readFileSync(`assets/img/look${L.i}-wear.json`, "utf8"));
    const k = iw / J.w;                                   // photo px -> page px, before the step out
    const [b0, b1, b2, b3] = J.box.map((v) => v * k);
    const ox = fx + BORDER, oy = fy + BORDER;
    // where the accessory sits once she has stepped out (walk: scale S from her feet, then dx)
    const X0 = ox + iw / 2 + (b0 - iw / 2) * S + dx, Y0 = oy + ih + (b1 - ih) * S;
    const W = (b2 - b0) * S, H = (b3 - b1) * S;
    const sc0 = Math.min(wb.w / W, wb.h / H) * 0.9;
    const fx0 = Math.round(wb.x + wb.w / 2 - (X0 + W / 2)), fy0 = Math.round(wb.y + wb.h / 2 - (Y0 + H / 2));
    const tFly = tWalk + 2.05, fly = 1.15;
    accMarkup = `
    <div id="${p}-wear" class="abs" style="left:${X0.toFixed(1)}px;top:${Y0.toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;z-index:36;overflow:visible">
      ${Wr.src
        ? `<img id="${p}-wimg" src="assets/img/${Wr.src}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain"/>`
        : `<img id="${p}-wimg" src="assets/img/look${L.i}-wear.png" alt="" style="position:absolute;max-width:none;left:${(-b0 * S).toFixed(1)}px;top:${(-b1 * S).toFixed(1)}px;width:${(iw * S).toFixed(1)}px;height:${(ih * S).toFixed(1)}px"/>`}
    </div>`;
    accScript = `
    // dress her: the accessory lifts off its photo, arcs across the spread and lands where she wears it
    tl.fromTo("#${p}-wear", { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${tFly.toFixed(2)});
    tl.fromTo("#${p}-pi${Wr.piece}", { opacity: 1 }, { opacity: 0.15, duration: 0.25, immediateRender: false }, ${tFly.toFixed(2)});
    tl.fromTo("#${p}-wear", { x: ${fx0}, scale: ${sc0.toFixed(3)}, transformOrigin: "50% 50%" }, { x: ${fx0}, scale: ${(sc0 * 1.18).toFixed(3)}, duration: 0.3, ease: "back.out(2)" }, ${tFly.toFixed(2)});
    tl.fromTo("#${p}-wear", { x: ${fx0}, scale: ${(sc0 * 1.18).toFixed(3)} }, { x: 0, scale: 1, duration: ${fly}, ease: "power2.inOut", immediateRender: false }, ${(tFly + 0.3).toFixed(2)});
    tl.fromTo("#${p}-wear", { y: ${fy0} }, { keyframes: [{ y: ${fy0 - 26}, duration: 0.3, ease: "power2.out" }, { y: ${Math.round(Math.min(fy0, 0) - 120)}, duration: ${(fly * 0.45).toFixed(2)}, ease: "sine.out" }, { y: 0, duration: ${(fly * 0.55).toFixed(2)}, ease: "power2.in" }] }, ${tFly.toFixed(2)});
    tl.fromTo("#${p}-wear", { rotation: 0, rotationY: 0, transformPerspective: 900 }, { keyframes: [{ rotation: -14, rotationY: 30, duration: 0.5 }, { rotation: 8, rotationY: -20, duration: 0.5 }, { rotation: 0, rotationY: 0, duration: 0.45 }], ease: "sine.inOut" }, ${tFly.toFixed(2)});
    tl.fromTo("#${p}-wimg", { filter: "drop-shadow(0px 30px 22px rgba(30,20,8,0.45))" }, { filter: "drop-shadow(0px 0px 0px rgba(30,20,8,0))", duration: 0.35, ease: "power1.in", immediateRender: false }, ${(tFly + 0.3 + fly - 0.3).toFixed(2)});
    // it settles on her with a little bounce
    tl.fromTo("#${p}-wear", { scaleY: 1 }, { keyframes: [{ scaleY: 0.94, duration: 0.1 }, { scaleY: 1, duration: 0.18 }], ease: "sine.out", immediateRender: false }, ${(tFly + 0.3 + fly).toFixed(2)});
    tl.fromTo("#${p}-pi${Wr.piece}", { opacity: 0.15 }, { opacity: 1, duration: 0.5, immediateRender: false }, ${(tFly + 0.3 + fly + 0.3).toFixed(2)});
    ${Wr.merge
      ? `// it lands on the bag in her hand and melts into it
    tl.fromTo("#${p}-wear", { opacity: 1 }, { opacity: 0, duration: 0.45, ease: "power1.in", immediateRender: false }, ${(tFly + 0.3 + fly + 0.1).toFixed(2)});`
      : `tl.fromTo("#${p}-wear", { opacity: 1 }, { opacity: 0, duration: 0.25, immediateRender: false }, ${(T.look - 0.3).toFixed(2)});`}`;
  }
  const body = `${bookShell(p, pickBg(L), left, right)}
    <!-- the photo on the left page -->
    <div id="${p}-frame" class="polar" style="left:${fx}px;top:${fy}px;width:${fw}px;height:${fh}px;padding:${BORDER}px;z-index:10">
      <img id="${p}-photo" src="assets/img/look${L.i}.png" alt="Look ${L.n} in the Galleria"/>
      <img id="${p}-soft" class="abs" style="left:${BORDER}px;top:${BORDER}px;width:${iw}px;height:${ih}px" src="assets/img/look${L.i}-soft.jpg" alt=""/>
      <div id="${p}-dim" class="abs" style="left:${BORDER}px;top:${BORDER}px;width:${iw}px;height:${ih}px;background:rgba(246,241,231,0.35)"></div>
    </div>
    <div id="${p}-floor" class="abs" style="left:${cx - 210}px;top:${bottom - 46}px;width:420px;height:80px;z-index:19;
         background: radial-gradient(ellipse at center, rgba(30,20,8,0.45) 0%, rgba(30,20,8,0) 68%);"></div>
    <!-- she walks out of the photo -->
    <div id="${p}-walk" class="abs" style="left:${fx + BORDER}px;top:${fy + BORDER}px;width:${iw}px;height:${ih}px;z-index:30;
         -webkit-mask-image: linear-gradient(180deg, #000 ${(L.fade || [80, 96])[0]}%, transparent ${(L.fade || [80, 96])[1]}%); mask-image: linear-gradient(180deg, #000 ${(L.fade || [80, 96])[0]}%, transparent ${(L.fade || [80, 96])[1]}%);">
${walker(p, L, tWalk)}
    </div>
${accMarkup}
    <div id="${p}-note" class="note" style="left:${fx - 24}px;top:${fy + fh - 112}px;z-index:34">${L.note[0]}<br/>${L.note[1]}</div>
${pieces}
    <div id="${p}-hand" class="hand abs" style="left:${BOOK.x + PAGE}px;width:${PAGE}px;top:${handY}px;font-size:36px;z-index:12">${L.hand}</div>
${flipSheet(p)}`;

  const rots = [-2.5, 2, -1.5, 2.5];
  const script = `${flipScript(p)}
    tl.fromTo("#${p}-bg", { scale: 1.0 }, { scale: 1.08, duration: ${T.look}, ease: "none" }, 0);
    tl.fromTo("#${p}-frame", { opacity: 0, y: 18, rotation: -1.2 }, { opacity: 1, y: 0, rotation: -1.2, duration: 0.4, ease: "power2.out" }, 0.5);
    tl.fromTo(["#${p}-title", "#${p}-sub"], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "power2.out" }, 0.7);
    // the walk: grow out of the frame from her feet, with two small steps
    tl.fromTo("#${p}-walk", { opacity: 0, scale: 1, x: 0, y: 0, transformOrigin: "50% 100%" }, { opacity: 1, duration: 0.01 }, 0.5);
    tl.fromTo("#${p}-walk", { scale: 1, x: 0 }, { scale: ${S}, x: ${dx}, duration: 1.5, ease: "power2.inOut" }, ${tWalk});
    ${L.video ? "" : `tl.fromTo("#${p}-walk", { y: 0 }, { keyframes: [{ y: -14, duration: 0.3 }, { y: 0, duration: 0.3 }, { y: -12, duration: 0.3 }, { y: 0, duration: 0.3 }, { y: -4, duration: 0.3 }], ease: "sine.inOut" }, ${tWalk});`}
    tl.fromTo("#${p}-walk", { rotationY: 0, transformPerspective: 1600 }, { rotationY: 6, duration: ${(T.look - tWalk - 0.3).toFixed(2)}, ease: "sine.inOut" }, ${tWalk});
    tl.fromTo("#${p}-soft", { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power1.inOut" }, ${tWalk + 0.1});
    tl.fromTo("#${p}-dim", { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power1.inOut" }, ${tWalk + 0.1});
    tl.fromTo("#${p}-floor", { opacity: 0, scaleX: 0.6 }, { opacity: 1, scaleX: 1, duration: 1.2, ease: "power2.out" }, ${tWalk + 0.3});
${accScript}
    tl.fromTo("#${p}-note", { opacity: 0, scale: 0.6, rotation: -8 }, { opacity: 1, scale: 1, rotation: -3, duration: 0.45, ease: "back.out(2)" }, ${tWalk + 1.6});
    // the pieces land on the right page, one by one
    ${pieceIds.map((k, j) => `
    tl.fromTo("#${p}-pc${k}", { opacity: 0, y: -60, scale: 1.12, rotation: ${rots[j % 4] * 3} }, { opacity: 1, y: 0, scale: 1, rotation: ${rots[j % 4]}, duration: 0.5, ease: "power3.out" }, ${(tWalk + 0.9 + j * 0.22).toFixed(2)});
    ${document_label(p, k, L, j, tWalk)}`).join("")}
    ${L.hero ? `tl.fromTo("#${p}-brand", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, ${(tWalk + 1.2).toFixed(2)});` : ""}
    tl.fromTo("#${p}-hand", { opacity: 0, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.7, ease: "power1.inOut" }, ${(tWalk + 2.6).toFixed(2)});
    // clear the spread for the next page turn
    tl.fromTo("#${p}-walk", { opacity: 1 }, { opacity: 0, duration: 0.25, immediateRender: false }, ${(T.look - 0.3).toFixed(2)});
    tl.fromTo(["#${p}-floor"], { opacity: 1 }, { opacity: 0, duration: 0.25, immediateRender: false }, ${(T.look - 0.3).toFixed(2)});`;
  return scene(p, T.look, body, script);
}
// her, cut out: a still photo, or a real walking clip with the first and last frames held either side of it
function walker(p, L, tWalk) {
  const st = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;filter: drop-shadow(0 22px 26px rgba(30,20,8,0.38));";
  if (!L.video) return `      <img id="${p}-cut" src="assets/img/look${L.i}-cut.png" alt="" style="${st}"/>`;
  const v = L.video, len = +(v.dur / v.rate).toFixed(2);
  return `      <img id="${p}-cut" class="clip" data-start="0" data-duration="${tWalk}" src="assets/img/look${L.i}-cut.png" alt="" style="${st}"/>
      <video id="${p}-vid" class="clip" data-start="${tWalk}" data-duration="${len}" data-playback-rate="${v.rate}" muted playsinline src="assets/img/${v.src}" style="${st}"></video>
      <img id="${p}-cut2" class="clip" data-start="${(tWalk + len).toFixed(2)}" data-duration="${(T.look - tWalk - len).toFixed(2)}" src="assets/img/${v.last}" alt="" style="${st}"/>`;
}
function document_label(p, k, L, j, tWalk) {
  if (L.hero && k === 0) return "";
  return `tl.fromTo("#${p}-pl${k}", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${(tWalk + 1.25 + j * 0.22).toFixed(2)});`;
}

// ---------------------------------------------------------------- intro
function introScene() {
  const p = "in";
  const tw = 188, th = 300, gx = 24, gy = 70;
  const x0 = Math.round(LCX - tw - gx / 2), y0 = BOOK.y + 150;
  let thumbs = "", script = "";
  LOOKS.forEach((L, k) => {
    const x = x0 + (k % 2) * (tw + gx), y = y0 + Math.floor(k / 2) * (th + gy);
    thumbs += `
    <div id="in-t${k}" class="polar" style="left:${x}px;top:${y}px;width:${tw}px;height:${th}px;padding:7px;z-index:10;overflow:hidden">
      <img src="assets/img/${dressed(L)}" alt="Look ${L.n}" style="object-position:50% 30%"/>
    </div>
    <div class="hand abs" style="left:${x}px;top:${y + th + 8}px;width:${tw}px;font-size:30px;z-index:10">look ${L.n}</div>`;
    script += `
    tl.fromTo("#in-t${k}", { scale: 1, rotation: ${k % 2 ? 1.5 : -1.5} }, { scale: 1.07, rotation: ${k % 2 ? 2.5 : -2.5}, duration: 0.5, ease: "back.out(2)" }, ${(0.5 + k * 0.32).toFixed(2)});
    tl.fromTo("#in-t${k}", { scale: 1.07 }, { scale: 1, duration: 0.4, ease: "power2.out", immediateRender: false }, ${(1.0 + k * 0.32).toFixed(2)});`;
  });
  const left = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:34px">MILAN · THE WINTER EDIT</div>
        <div class="hand abs" style="left:0;width:${PAGE}px;top:${BOOK.h - 150}px;font-size:38px">from the Duomo to the Galleria</div>`;
  const right = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:120px">THE OUTFIT EDIT</div>
        <div class="abs" style="left:0;width:${PAGE}px;top:190px;text-align:center;font-family:'Playfair Display';font-size:92px;line-height:1.0">${LOOKS.length} Milan<br/><i>looks</i></div>
        <div class="rule abs" style="left:${PAGE / 2 - 90}px;width:180px;top:408px"></div>
        <div class="abs" style="left:0;width:${PAGE}px;top:432px;text-align:center;font-family:'Playfair Display';font-style:italic;font-size:42px;color:${GOLD}">shop every piece</div>`;
  const body = `${bookShell(p, BG === "stock" ? "bg-duomo.jpg" : "bg-look1.jpg", left, right)}
${thumbs}
    <div id="in-cut" class="abs" style="left:${RCX - 150}px;top:${BOOK.y + 560}px;width:300px;height:${Math.round(300 * 1884 / 852)}px;z-index:14">
      <img src="assets/img/look1-cut.png" alt="" style="width:100%;height:100%;filter: drop-shadow(0 18px 20px rgba(30,20,8,0.35));
        -webkit-mask-image: linear-gradient(180deg, #000 78%, transparent 92%); mask-image: linear-gradient(180deg, #000 78%, transparent 92%);"/>
    </div>
    <div id="in-hand" class="hand abs" style="left:${BOOK.x + PAGE}px;width:${PAGE}px;top:${BOOK.y + BOOK.h - 175}px;font-size:36px;z-index:16;line-height:1.05">my outfit on the left,<br/>the pieces on the right</div>`;
  script = `
    tl.fromTo("#in-bg", { scale: 1.1 }, { scale: 1.02, duration: ${T.intro}, ease: "none" }, 0);
    tl.fromTo("#in-cut", { y: 0, scale: 1, transformOrigin: "50% 100%" }, { y: -10, scale: 1.06, duration: ${T.intro}, ease: "sine.inOut" }, 0);${script}
    tl.fromTo("#in-hand", { clipPath: "inset(0 0% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.1 }, 0);`;
  return scene("in", T.intro, body, script);
}

// ---------------------------------------------------------------- shop the look (end)
function shopScene() {
  const p = "sh";
  // left page: her four looks standing together
  const cw = 150;
  let cuts = "", script = "";
  const order = [1, 0, 3, 2];
  const xs = [LCX - 190, LCX - 70, LCX + 50, LCX + 160];
  LOOKS.forEach((L, k) => {
    const sz = size(`assets/img/${dressed(L, true)}`);
    const w = cw * (sz.w / 626), h = Math.round(w * sz.h / sz.w);
    const x = Math.round(xs[k] - w / 2), y = BOOK.y + 1000 - h;
    cuts += `
    <div id="sh-c${k}" class="abs" style="left:${x}px;top:${y}px;width:${Math.round(w)}px;height:${h}px;z-index:${14 + order[k]}">
      <img src="assets/img/${dressed(L, true)}" alt="Look ${L.n}" style="width:100%;height:100%;filter: drop-shadow(0 12px 14px rgba(30,20,8,0.3));
       -webkit-mask-image: linear-gradient(180deg, #000 82%, transparent 95%); mask-image: linear-gradient(180deg, #000 82%, transparent 95%);"/>
    </div>`;
    script += `
    tl.fromTo("#sh-c${k}", { opacity: 0, y: 40, scale: 0.92, transformOrigin: "50% 100%" }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power3.out" }, ${(0.55 + k * 0.15).toFixed(2)});`;
  });
  // right page: every piece, grouped by look
  let grid = "";
  const all = LOOKS.map((L) => [L.hero, ...(L.small || []), ...(L.grid || [])].filter(Boolean).map((x) => ({ src: x.src, label: x.label || x.brand })));
  const s = 104, gap = 12;
  let y = BOOK.y + 290, n = 0;
  all.forEach((row, r) => {
    const rowW = row.length * s + (row.length - 1) * gap, x0 = Math.round(RCX - rowW / 2 + 22);
    grid += `<div class="hand abs" style="left:${BOOK.x + PAGE + 10}px;top:${y + 30}px;font-size:28px;width:40px;text-align:left;z-index:12">${LOOKS[r].n}</div>`;
    row.forEach((pc, k) => {
      grid += `
    <div id="sh-p${n}" class="polar" style="left:${x0 + k * (s + gap)}px;top:${y}px;width:${s}px;height:${s}px;padding:5px;z-index:12"><img src="assets/img/${pc.src}" alt="${pc.label}"/></div>`;
      script += `
    tl.fromTo("#sh-p${n}", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(1.8)" }, ${(0.9 + n * 0.07).toFixed(2)});`;
      n++;
    });
    y += s + 30;
  });
  const left = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:34px">WINTER IN MILAN · ${LOOKS.length} LOOKS</div>
        <div class="head abs" style="left:0;width:${PAGE}px;top:76px">SHOP<br/>THE LOOK</div>
        <div class="rule abs" style="left:${PAGE / 2 - 80}px;width:160px;top:214px"></div>
        <div class="abs" style="left:0;width:${PAGE}px;top:${1020}px;text-align:center;font-family:'Playfair Display';font-size:30px">every piece, linked</div>
        <div class="abs" style="left:0;width:${PAGE}px;top:${1064}px;text-align:center;font-family:'Playfair Display';font-style:italic;font-size:26px;color:${GOLD}">on my LTK</div>`;
  const right = `
        <div class="kicker abs" style="left:0;width:${PAGE}px;top:34px">EVERY PIECE</div>
        <div class="hand abs" style="left:0;width:${PAGE}px;top:${BOOK.h - 150}px;font-size:40px">tap the link in bio</div>`;
  const body = `${bookShell(p, BG === "stock" ? "bg-duomo.jpg" : "bg-look3.jpg", left, right)}
${cuts}
${grid}
${flipSheet(p)}`;
  script = `${flipScript(p)}
    tl.fromTo("#sh-bg", { scale: 1.02 }, { scale: 1.08, duration: ${T.shop}, ease: "none" }, 0);${script}`;
  return scene("sh", T.shop, body, script);
}

// ---------------------------------------------------------------- logo card
function logoScene() {
  const body = `
    <img class="bg" src="assets/img/paper.jpg" alt="" style="inset:0;width:${W}px;height:${H}px"/>
    <img id="lg-logo" class="abs" src="assets/img/gfs-logo.png" alt="Global Fashion Stylist" style="left:${W / 2 - 230}px;top:560px;width:460px;height:444px"/>
    <div id="lg-name" class="kicker abs" style="left:0;width:${W}px;top:1080px;font-size:24px;letter-spacing:0.42em;color:${INK}">GLOBAL FASHION STYLIST</div>
    <div id="lg-tag" class="abs" style="left:0;width:${W}px;top:1130px;text-align:center;font-family:'Playfair Display';font-style:italic;font-size:44px;color:${GOLD}">Refind Her. Restyle her.</div>`;
  const script = `
    tl.fromTo("#lg-logo", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.7, ease: "power3.out" }, 0.1);
    tl.fromTo(["#lg-name", "#lg-tag"], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.15, ease: "power2.out" }, 0.5);`;
  return scene("lg", T.logo, body, script);
}

// ---------------------------------------------------------------- write
mkdirSync("compositions", { recursive: true });
const scenes = [["in", T.intro, introScene()], ...LOOKS.map((L) => [`l${L.i}`, T.look, lookScene(L)]), ["sh", T.shop, shopScene()], ["lg", T.logo, logoScene()]];
let t = 0, hosts = "";
for (const [id, d, html] of scenes) {
  writeFileSync(`compositions/${id}.html`, html);
  hosts += `
      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${t.toFixed(2)}" data-duration="${d}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`;
  t += d;
}
const total = +t.toFixed(2);
writeFileSync("index.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${CREAM}; }
      #root { position: relative; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">${hosts}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log("built", scenes.length, "scenes,", total, "s");
