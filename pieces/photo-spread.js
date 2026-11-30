import {txt, label, glyphs, pose, glide, span, clamp, easeInOut, fade, leave} from '../../kit.js';

// A trend-source page on a flat paper field: up to three photos dealt in as a fan of cards (the middle one larger,
// the side ones tipped), a tag in a pill, a headline that comes up word by word, and one line of small print naming
// the source. Every colour comes from props (paper, ink, accent), so a brand palette drops straight in. Pure in t.
export const meta = {duration: 5, live: true};
export const defaults = {
  photos: [], tag: 'Trend', tagAt: .1, lines: ['Pyjamas are', 'partywear now.'], headAt: .5, source: '', sourceAt: 1.2,
  paper: '#F6F1E7', ink: '#111111', accent: '#B99042', dealAt: .15, dealStep: .22, top: 300, cardsY: 690,
};

const W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
const abs = s => /^(\/|https?:|data:)/.test(s) ? s : '/' + s;
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => ok(null); i.src = abs(src); });

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, d3 = window.d3;
  const pics = await Promise.all(p.photos.map(load));
  el.style.background = p.paper;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid slice').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', p.paper);
  const defs = svg.append('defs');
  defs.append('filter').attr('id', 'ps-lift').attr('x', '-30%').attr('y', '-30%').attr('width', '160%').attr('height', '160%')
    .append('feDropShadow').attr('dx', 0).attr('dy', 18).attr('stdDeviation', 26).attr('flood-color', '#000').attr('flood-opacity', .22);

  // the fan: middle card last, on top
  const n = pics.length, slots = n === 3 ? [{x: 250, r: -7, w: 360, i: 0}, {x: 830, r: 7, w: 360, i: 2}, {x: 540, r: 0, w: 450, i: 1}]
    : n === 2 ? [{x: 370, r: -5, w: 400, i: 0}, {x: 710, r: 5, w: 400, i: 1}] : [{x: 540, r: 0, w: 480, i: 0}];
  const cards = slots.filter(s => pics[s.i]).map((s, k) => {
    const img = pics[s.i], h = s.w * img.naturalHeight / img.naturalWidth, cy = p.cardsY + h / 2 + (s.w < 400 ? 40 : 0);
    const g = svg.append('g'), inner = g.append('g');
    inner.append('rect').attr('x', -s.w / 2 - 12).attr('y', -h / 2 - 12).attr('width', s.w + 24).attr('height', h + 24).attr('fill', '#fff').attr('filter', 'url(#ps-lift)');
    inner.append('image').attr('href', abs(p.photos[s.i])).attr('x', -s.w / 2).attr('y', -h / 2).attr('width', s.w).attr('height', h).attr('preserveAspectRatio', 'xMidYMid slice');
    return {g, inner, s, cy, at: p.dealAt + [0, 1, 2][k] * p.dealStep, bottom: cy + h / 2 + 12};
  });
  const low = Math.max(0, ...cards.map(c => c.bottom));

  // tag pill, headline, source
  const top = svg.append('g'), tagW = 40 + String(p.tag).length * 22;
  const pill = top.append('g');
  pill.append('rect').attr('x', W / 2 - tagW / 2).attr('y', p.top).attr('width', tagW).attr('height', 54).attr('rx', 27).attr('fill', p.ink);
  label(pill, W / 2, p.top + 36, p.tag, {size: 22, anchor: 'middle', color: p.paper});
  const size = 84, units = p.lines.flatMap((line, i) => glyphs(top, String(line).toUpperCase(), W / 2, p.top + 160 + i * 100, size, {by: 'word', anchor: 'middle', color: p.ink, role: 'wide'}));
  const source = p.source ? label(svg, W / 2, Math.min(1440, low + 64), p.source, {size: 19, anchor: 'middle', color: p.ink}) : null;
  const rule = svg.append('rect').attr('y', Math.min(1440, low + 64) - 52).attr('height', 3).attr('fill', p.accent);

  return {
    seek(t) {
      const out = leave(t, p.life, .3);
      cards.forEach(({g, inner, s, cy, at}) => {
        const q = glide(span(t, at, .55));
        g.attr('transform', `translate(${s.x} ${cy + (1 - q) * 260}) rotate(${s.r * q + (1 - q) * s.r * 2.2})`).attr('opacity', clamp(q * 2) * (1 - out));
        inner.attr('transform', `scale(${1.004 + .02 * span(t, at + .5, 6)})`);
      });
      pill.attr('opacity', fade(t, p.tagAt, .3) * (1 - out));
      units.forEach((u, i) => { const q = span(t, p.headAt + i * .14, .35); pose(u, {y: (1 - glide(q)) * 20, o: easeInOut(q) * (1 - out), blur: (1 - glide(q)) * 8}); });
      source?.attr('opacity', fade(t, p.sourceAt, .4) * (1 - out));
      const rq = glide(span(t, p.sourceAt - .1, .5)); rule.attr('x', W / 2 - 60 * rq).attr('width', 120 * rq).attr('opacity', 1 - out);
    },
  };
}
