import {label, glyphs, pose, glide, span, easeInOut, fade, leave} from '../../kit.js';

// A full-frame type card on a flat field: lines [{text, at, size, color}] come up word by word out of a soft blur,
// centred around `y`, with a short accent rule drawing under them and an optional line of small print. For a
// closing line or an end card in a brand palette (field, ink, accent all from props). Pure in t.
export const meta = {duration: 3.5, live: true};
export const defaults = {lines: [{text: 'Comfort is the', at: .2}, {text: 'new glamour.', at: .55}], y: 860, size: 92, pitch: 118,
  field: '#F6F1E7', ink: '#111111', accent: '#B99042', ruleAt: 1.1, print: '', printAt: 1.3};

const W = 1080, H = 1920;
export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, d3 = window.d3;
  el.style.background = p.field;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid slice').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', p.field);
  const top = p.y - (p.lines.length - 1) * p.pitch / 2;
  const lines = p.lines.map((l, i) => ({l, units: glyphs(svg, String(l.text).toUpperCase(), W / 2, top + i * p.pitch, l.size ?? p.size, {by: 'word', anchor: 'middle', color: l.color ?? p.ink, role: 'wide'})}));
  const ry = top + (p.lines.length - 1) * p.pitch + 70, rule = svg.append('rect').attr('y', ry).attr('height', 4).attr('fill', p.accent);
  const print = p.print ? label(svg, W / 2, ry + 76, p.print, {size: 22, anchor: 'middle', color: p.ink}) : null;
  return {
    seek(t) {
      const out = leave(t, p.life, .3);
      lines.forEach(({l, units}) => units.forEach((u, i) => { const q = span(t, l.at + i * .12, .4); pose(u, {y: (1 - glide(q)) * 22, o: easeInOut(q) * (1 - out), blur: (1 - glide(q)) * 9}); }));
      const q = glide(span(t, p.ruleAt, .5)); rule.attr('x', W / 2 - 70 * q).attr('width', 140 * q).attr('opacity', 1 - out);
      print?.attr('opacity', fade(t, p.printAt, .4) * (1 - out));
    },
  };
}
