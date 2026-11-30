import {label, txt, fade, glide, span, clamp} from '../../kit.js';
import {figure, SHAPES} from './_figure.js';

// The reference sheet: the base figures side by side at the same scale, each labelled with its shape and its
// shoulder : waist : hip ratio. outfit 'base' shows the bodies; any outfit name dresses all of them alike.
// Drawn on a wide page (W x H props) so it can be saved as one image; figures arrive one after another.
export const meta = {duration: 3, live: true};
export const defaults = {shapes: ['apple', 'pear', 'hourglass', 'rectangle', 'inverted'], outfit: 'base', W: 2700, H: 1560,
  title: 'Base figures', paper: '#F6F1E7', ink: '#111111', accent: '#B99042', step: .2};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, d3 = window.d3, {W, H} = p;
  el.style.background = p.paper;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  svg.append('defs'); svg.append('rect').attr('width', W).attr('height', H).attr('fill', p.paper);
  const head = svg.append('g');
  label(head, W / 2, 110, p.title, {size: 26, anchor: 'middle', color: p.ink});
  label(head, W / 2, 175, p.subtitle ?? 'shoulders : waist : hips · same scale', {size: 17, anchor: 'middle', color: '#6B655F'});
  head.append('rect').attr('x', W / 2 - 60).attr('y', 200).attr('width', 120).attr('height', 4).attr('fill', p.accent);
  const n = p.shapes.length, colW = W / n, scale = Math.min(1.05, (H - 520) / 1000);
  const items = p.shapes.map((shape, i) => {
    const s = SHAPES[shape], cx = colW * (i + .5), g = svg.append('g');
    const fg = g.append('g').attr('transform', `translate(${cx} 260) scale(${scale})`);
    figure(fg, {shape, outfit: p.outfits?.[i] ?? p.outfit, palette: {accent: p.accent}});
    const name = txt(g, cx, 260 + 1000 * scale + 110, (p.labels?.[i] ?? s.label).toUpperCase(), {size: 44, role: 'text', weight: 600, anchor: 'middle', color: p.ink});
    const ratio = p.labels ? null : label(g, cx, 260 + 1000 * scale + 160, [s.sh, s.wa, s.hi].map(v => +v.toFixed(2)).map(v => Number.isInteger(v) ? v.toFixed(1) : String(v)).join(' : '), {size: 22, anchor: 'middle', color: '#6B655F'});
    return {g, i};
  });
  return {seek(t) { items.forEach(({g, i}) => { const q = glide(span(t, i * p.step, .5)); g.attr('opacity', clamp(q * 1.5)).attr('transform', `translate(0 ${(1 - q) * 30})`); }); }};
}
