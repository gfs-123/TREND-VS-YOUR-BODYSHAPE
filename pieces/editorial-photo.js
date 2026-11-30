import {txt, glide, span, clamp, easeInOut, fade, leave} from '../../kit.js';

// An editorial cutaway: one photo edge to edge (slow push-in, optional blur and black-and-white), with
//   hook   heavy lowercase words stacked in the middle, one per line, landing one after another ([{text, at}])
//   words  big thin capitals broken over two lines with a hyphen ("SEN-\nSUAL"), in the accent with a soft shadow,
//          set off-centre; each replaces the one before ([{text, at, x, y, anchor}])
//   boxes  small lowercase captions on white highlight boxes, wiped in left to right ([{lines, at, until, x, y}])
//   arrows two thin double-headed arrows crossing in an X (arrows: {at, color})
// Colours from props (accent, ink, box). Pure in t.
export const meta = {duration: 4, live: true};
export const defaults = {
  src: '', push: .05, blur: 0, mono: false, dim: 0, focus: [.5, .4],
  hook: [], hookY: 760, hookSize: 150, hookColor: '#FFFFFF',
  words: [], wordSize: 190, accent: '#B99042', shadow: true,
  boxes: [], boxSize: 40, box: '#FFFFFF', ink: '#111111',
  arrows: null,
};
const W = 1080, H = 1920;
const abs = s => /^(\/|https?:|data:)/.test(s) ? s : '/' + s;

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, d3 = window.d3;
  if (p.src) { const i = new Image(); i.src = abs(p.src); await i.decode().catch(() => {}); }
  el.style.background = p.ink;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid slice').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  const defs = svg.append('defs'), id = 'ep' + Math.round(Math.abs(Math.sin((p.src.length + 1) * 7.3 + p.words.length) * 1e6));
  const f = defs.append('filter').attr('id', `${id}-sh`).attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
  f.append('feDropShadow').attr('dx', 0).attr('dy', 4).attr('stdDeviation', 6).attr('flood-color', '#000').attr('flood-opacity', .45);
  const pic = svg.append('g'), fx = p.focus[0] * W, fy = p.focus[1] * H;
  const filters = [p.blur ? `blur(${p.blur}px)` : '', p.mono ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
  pic.append('image').attr('href', abs(p.src)).attr('x', -40).attr('y', -40).attr('width', W + 80).attr('height', H + 80).attr('preserveAspectRatio', 'xMidYMid slice').style('filter', filters || null);
  if (p.dim) svg.append('rect').attr('width', W).attr('height', H).attr('fill', '#000').attr('opacity', p.dim);

  // hook: stacked heavy lowercase
  const hook = p.hook.map((h, i) => ({h, node: txt(svg, W / 2, p.hookY + i * p.hookSize * .92, String(h.text).toLowerCase(), {size: p.hookSize, role: 'bold', weight: 800, anchor: 'middle', color: p.hookColor}).attr('filter', `url(#${id}-sh)`)}));
  // the big hyphenated words
  const words = p.words.map(w => {
    const node = txt(svg, w.x ?? 90, w.y ?? 980, String(w.text).toUpperCase(), {size: w.size ?? p.wordSize, role: 'text', weight: 500, leading: .9, anchor: w.anchor ?? 'start', color: w.color ?? p.accent, spacing: -.01});
    if (p.shadow) node.attr('filter', `url(#${id}-sh)`);
    return {w, node};
  });
  // caption boxes
  const boxes = p.boxes.map(b => {
    const g = svg.append('g'), lines = [].concat(b.lines), size = b.size ?? p.boxSize, pitch = size * 1.28, x = b.x ?? 150, y = b.y ?? 1240;
    const rows = lines.map((line, i) => {
      const ty = y + i * pitch, text = txt(g, x + 10, ty, String(line).toLowerCase(), {size, role: 'text', weight: 500, color: p.ink});
      const w = (text.node().getComputedTextLength?.() || line.length * size * .55) + 20;
      const rect = g.insert('rect', 'text').attr('x', x).attr('y', ty - size * .92).attr('height', size * 1.22).attr('fill', p.box);
      const clip = defs.append('clipPath').attr('id', `${id}-b${b.at}-${i}`).append('rect').attr('x', x).attr('y', ty - size).attr('height', size * 1.5);
      text.attr('clip-path', `url(#${id}-b${b.at}-${i})`);
      return {rect, clip, w, i};
    });
    return {b, g, rows};
  });
  // the X of arrows
  let arrows = null;
  if (p.arrows) {
    const c = p.arrows.color ?? p.accent, a = svg.append('g');
    const mk = defs.append('marker').attr('id', `${id}-ah`).attr('viewBox', '0 0 10 10').attr('refX', 8).attr('refY', 5).attr('markerWidth', 7).attr('markerHeight', 7).attr('orient', 'auto-start-reverse');
    mk.append('path').attr('d', 'M0 0L10 5L0 10z').attr('fill', c);
    const lines = (p.arrows.lines ?? [[300, 560, 860, 1360], [930, 480, 330, 1420]]).map(([x1, y1, x2, y2]) => a.append('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2).attr('stroke', c).attr('stroke-width', 4).attr('marker-start', `url(#${id}-ah)`).attr('marker-end', `url(#${id}-ah)`));
    arrows = {at: p.arrows.at ?? .3, lines};
  }

  return {
    seek(t) {
      const out = leave(t, p.life, .25), s = 1 + p.push * (1 - Math.exp(-t / 4));
      pic.attr('transform', `translate(${fx} ${fy}) scale(${s.toFixed(4)}) translate(${-fx} ${-fy})`);
      hook.forEach(({h, node}) => { const q = span(t, h.at, .22); node.attr('opacity', clamp(q * 2) * (1 - out)).attr('transform', `translate(0 ${(1 - glide(q)) * 30})`); });
      words.forEach(({w, node}, i) => {
        const next = words[i + 1], q = span(t, w.at, .3), gone = next ? span(t, next.w.at - .05, .15) : 0;
        node.attr('opacity', easeInOut(q) * (1 - gone) * (1 - out)).style('filter', q < 1 ? `blur(${((1 - glide(q)) * 12).toFixed(1)}px)` : null);
      });
      boxes.forEach(({b, g, rows}) => {
        const gone = b.until != null ? fade(t, b.until, .2) : 0;
        g.attr('opacity', (1 - gone) * (1 - out));
        rows.forEach(({rect, clip, w, i}) => { const q = glide(span(t, b.at + i * .18, .35)); rect.attr('width', w * q); clip.attr('width', w * q); });
      });
      if (arrows) arrows.lines.forEach((l, i) => { const q = glide(span(t, arrows.at + i * .15, .35)); l.attr('opacity', q * (1 - out)).attr('stroke-dasharray', '2000').attr('stroke-dashoffset', 2000 * (1 - q)); });
    },
  };
}
