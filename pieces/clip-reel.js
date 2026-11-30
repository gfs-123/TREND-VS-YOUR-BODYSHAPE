import {C, stage, word, wordFit, label, txt, ring, stroke, draw, fade, glide, span, clamp, easeInOut, leave, drift} from '../../kit.js';

// A full-frame shot built from the user's own footage (a folder of extracted frames) or a still photo, in the theme's
// frame device: the picture as a clean card over a blurred, enlarged copy of itself (layout 'card'), or edge to edge
// (layout 'full'). On top: one word at a time in the middle band (words [{text, at, face, y}]), and pointer notes
// that ring a detail and run a hairline out to a shelf of small print (notes [{text, sub, at, px, py, side, ly}],
// px/py in frame pixels, or in fractions of the card with `onCard: true`). The clip plays from `start` at `speed`
// and turns back at its ends, so a short clip can carry a longer shot. Deterministic: every value is set from t.
export const meta = {duration: 6, live: true};
export const defaults = {
  frames: '', count: 0, fps: 24, start: 0, speed: 1, still: '',
  layout: 'card', card: {x: 170, y: 250, w: 740}, push: .035, blur: 38, dim: .5,
  words: [], wordY: 1180, wordW: 860, wordMax: 190, notes: [], kicker: '', print: '', printY: 1440,
};

const W = 1080, H = 1920;
const abs = s => /^(\/|https?:|data:)/.test(s) ? s : '/' + s;
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => ok(null); i.src = abs(src); });

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props, card: {...defaults.card, ...props.card}};
  const pics = p.still ? [await load(p.still)] : (await Promise.all(Array.from({length: p.count}, (_, i) => load(p.frames.replace('{n}', String(i + 1).padStart(3, '0')))))).filter(Boolean);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  Object.assign(cv.style, {position: 'absolute', inset: 0, width: '100%', height: '100%'});
  el.appendChild(cv);
  const ctx = cv.getContext('2d'), st = stage(el, {mode: 'overlay'});
  el.style.background = C.ink;
  st.svg.style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  const g = st.root.append('g').attr('filter', st.soft);

  // the picture's own aspect decides the card's height (a still), or 9:16 (footage)
  const aspect = pics[0] ? pics[0].naturalHeight / pics[0].naturalWidth : 16 / 9;
  const cw = p.card.w, ch = Math.round(cw * aspect), cx = p.card.x, cy = p.card.y;
  const duration = pics.length / p.fps;
  const frameAt = t => {
    if (pics.length < 2) return pics[0];
    let s = p.start + t * p.speed; const period = 2 * duration;
    s = ((s % period) + period) % period; if (s > duration) s = period - s;          // turns back at the ends
    return pics[Math.min(pics.length - 1, Math.floor(s * p.fps))];
  };
  const cover = (img, x, y, w, h, scale = 1) => {
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * scale, iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  };

  // words, one at a time
  const words = p.words.map((w, i) => {
    const face = w.face ?? (i % 2 ? 'tall' : 'wide'), size = w.size ?? wordFit(w.text, p.wordW, face === 'tall' ? p.wordMax * 1.6 : p.wordMax, face);
    return {...w, unit: word(g, w.text, W / 2, w.y ?? p.wordY, size, {face, seed: i + 1})};
  });
  // pointer notes
  const pt = n => n.onCard ? [cx + n.px * cw, cy + n.py * ch] : [n.px, n.py];
  const notes = p.notes.map(n => {
    const [x, y] = pt(n), side = n.side ?? (x > W / 2 ? 'left' : 'right'), ly = n.ly ?? y;
    const sx = side === 'left' ? 110 : W - 110, ex = side === 'left' ? 340 : W - 340;
    const ng = g.append('g'), circle = ring(ng, x, y, 26, C.white, 2.5), line = stroke(ng, `M${x + (side === 'left' ? -26 : 26)} ${y}L${ex} ${ly}L${sx} ${ly}`, C.white, 2);
    const anchor = side === 'left' ? 'start' : 'end', head = label(ng, sx, ly - 18, n.text, {size: 26, anchor, color: C.white});
    const sub = n.sub ? txt(ng, sx, ly + 44, n.sub, {size: 30, anchor, role: 'text', color: C.white}) : null;
    return {n, circle, line, head, sub, x, y};
  });
  const kicker = p.kicker ? label(g, W / 2, 350, p.kicker, {size: 22, anchor: 'middle'}) : null;
  const print = p.print ? label(g, W / 2, p.printY, p.print, {size: 20, anchor: 'middle'}) : null;

  return {
    seek(t) {
      const img = frameAt(t), out = leave(t, p.life, .25);
      ctx.save(); ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
      if (img) {
        if (p.layout === 'full') cover(img, 0, 0, W, H, drift(t, p.push, 5));
        else {
          ctx.filter = `blur(${p.blur}px) brightness(${1 - p.dim})`; cover(img, -80, -80, W + 160, H + 160, 1.15 * drift(t, p.push, 5)); ctx.filter = 'none';
          const q = glide(span(t, 0, .45)), s = .94 + .06 * q;
          ctx.globalAlpha = clamp(q * 1.6);
          ctx.translate(cx + cw / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-(cx + cw / 2), -(cy + ch / 2));
          ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
          ctx.fillStyle = C.ink; ctx.fillRect(cx, cy, cw, ch); ctx.shadowColor = 'transparent';
          ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip(); cover(img, cx, cy, cw, ch, drift(t, p.push * .6, 5));
        }
      }
      ctx.restore();
      words.forEach((w, i) => { const next = words[i + 1]; w.unit.set(t, w.at, Math.max(out, next ? glide(span(t, next.at - .05, .25)) : 0)); });
      notes.forEach(({n, circle, line, head, sub}) => {
        const q = glide(span(t, n.at, .35)), o = (1 - out) * (n.until != null ? 1 - fade(t, n.until, .25) : 1);
        circle.attr('opacity', clamp(q * 2) * o).attr('stroke-width', 2.5);
        draw(line, glide(span(t, n.at + .1, .4))); line.attr('opacity', o);
        head.attr('opacity', fade(t, n.at + .3, .3) * o); sub?.attr('opacity', fade(t, n.at + .4, .3) * o);
      });
      kicker?.attr('opacity', fade(t, .2, .4) * (1 - out));
      print?.attr('opacity', fade(t, .4, .4) * (1 - out));
    },
  };
}
