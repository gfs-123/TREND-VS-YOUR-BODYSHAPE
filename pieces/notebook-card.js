import {glide, span, clamp, easeInOut, fade, leave} from '../../kit.js';

// A journal page, full frame: a lined paper page (slightly tilted, soft shadow, stitched spine on the left) on a
// darker surround, handwritten lines that write themselves on left to right ([{text, at, x, y, size, color}]), an
// optional short accent rule, and up to three small photos stuck on like a collage (photos [{src, x, y, w, r, at}]).
// The script face is Pinyon Script (bundled with the historical theme). Colours from props. Pure in t.
export const meta = {duration: 4, live: true};
export const defaults = {
  lines: [{text: 'Refind Her.', at: .3, x: 170, y: 820}, {text: 'Restyle her.', at: 1.3, x: 300, y: 1060}], size: 150, write: .9,
  paper: '#FBF8F1', surround: '#2A2520', rule: '#D9D3C7', ink: '#111111', accent: '#B99042', ruleAt: 2.2, photos: [], tilt: -3,
};
const W = 1080, H = 1920, FONT = 'ContentSkills Pinyon';
const abs = s => /^(\/|https?:|data:)/.test(s) ? s : '/' + s;

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, d3 = window.d3;
  if (![...document.fonts].some(f => f.family === FONT)) {
    const face = new FontFace(FONT, 'url(/library/themes/historical/fonts/files/PinyonScript-Regular.ttf)');
    document.fonts.add(await face.load().catch(() => face));
  }
  await document.fonts.load(`80px "${FONT}"`).catch(() => {});
  await Promise.all(p.photos.map(ph => { const i = new Image(); i.src = abs(ph.src); return i.decode().catch(() => {}); }));
  el.style.background = p.surround;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid slice').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  const defs = svg.append('defs'), id = 'nb' + p.lines.length + Math.round(p.size);
  defs.append('filter').attr('id', `${id}-sh`).attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%').append('feDropShadow').attr('dx', 0).attr('dy', 20).attr('stdDeviation', 30).attr('flood-color', '#000').attr('flood-opacity', .45);
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', p.surround);
  const page = svg.append('g'), inner = page.append('g').attr('transform', `rotate(${p.tilt} 540 960)`);
  inner.append('rect').attr('x', 60).attr('y', 200).attr('width', 980).attr('height', 1520).attr('fill', p.paper).attr('filter', `url(#${id}-sh)`);
  for (let y = 330; y < 1680; y += 58) inner.append('line').attr('x1', 150).attr('x2', 1000).attr('y1', y).attr('y2', y).attr('stroke', p.rule).attr('stroke-width', 1.5);
  for (let y = 260; y < 1680; y += 120) inner.append('circle').attr('cx', 92).attr('cy', y).attr('r', 5).attr('fill', p.surround).attr('opacity', .6);
  const photos = p.photos.map(ph => { const g = inner.append('g'), h = ph.h ?? ph.w * 1.25;
    g.append('rect').attr('x', -ph.w / 2 - 10).attr('y', -h / 2 - 10).attr('width', ph.w + 20).attr('height', h + 20).attr('fill', '#fff').attr('filter', `url(#${id}-sh)`);
    g.append('image').attr('href', abs(ph.src)).attr('x', -ph.w / 2).attr('y', -h / 2).attr('width', ph.w).attr('height', h).attr('preserveAspectRatio', 'xMidYMid slice');
    return {ph, g}; });
  const lines = p.lines.map((l, i) => {
    const node = inner.append('text').attr('x', l.x).attr('y', l.y).attr('fill', l.color ?? p.ink).style('font', `${l.size ?? p.size}px "${FONT}"`).text(l.text);
    const w = node.node().getComputedTextLength?.() || 600, clip = defs.append('clipPath').attr('id', `${id}-c${i}`).append('rect').attr('x', l.x - 40).attr('y', l.y - (l.size ?? p.size) * 1.2).attr('height', (l.size ?? p.size) * 1.8);
    node.attr('clip-path', `url(#${id}-c${i})`);
    return {l, clip, w};
  });
  const last = p.lines.at(-1), rule = inner.append('rect').attr('y', (last?.y ?? 1000) + 70).attr('height', 5).attr('fill', p.accent);
  const rx = (last?.x ?? 300) + 20;
  return {
    seek(t) {
      const out = leave(t, p.life, .3);
      page.attr('opacity', 1 - out);
      photos.forEach(({ph, g}) => { const q = glide(span(t, ph.at ?? 0, .4)); g.attr('transform', `translate(${ph.x} ${ph.y}) rotate(${ph.r ?? 0}) scale(${1.15 - .15 * q})`).attr('opacity', clamp(q * 2)); });
      lines.forEach(({l, clip, w}) => clip.attr('width', (w + 80) * easeInOut(span(t, l.at, p.write))));
      const q = glide(span(t, p.ruleAt, .5)); rule.attr('x', rx).attr('width', 260 * q);
    },
  };
}
