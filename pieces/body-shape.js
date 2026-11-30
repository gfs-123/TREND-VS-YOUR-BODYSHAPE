import {C, stage, word, wordFit, label, txt, rule, stroke, draw, dot, fade, glide, span, clamp, easeInOut, leave, drift, about} from '../../kit.js';

// A styling diagram for one body shape, full frame on a bone field: a figure in the look (by default an olive
// sleeveless jumpsuit with a wide leg, a black bag, gold hoops, low mules) drawn to the shape's proportions,
// with accent guide lines measuring shoulders, waist and hips. At `fixAt` the styling fix for that shape is drawn
// onto the figure (fix: belt | wide-belt | jacket | deep-v | cap-sleeve | cuff), and `tips` [{text, at}] land as
// small print on hairline shelves. shape: hourglass | pear | apple | rectangle | inverted. Pure in t.
export const meta = {duration: 5, live: true};
export const defaults = {
  shape: 'hourglass', name: 'Hourglass', index: 1, of: 5, nameAt: .15, guideAt: .35, fixAt: 1.4, fix: 'belt',
  tips: [{text: 'Thin belt', at: 1.6}, {text: 'At the natural waist', at: 2.1}], field: 'bone',
  colors: {suit: '#5F6243', suitDark: '#4A4C33', skin: '#E2B596', hair: '#C9A46A', bag: '#141414', gold: '#C8A15A', jacket: '#141416'},
};

// half-widths at shoulder, bust, waist, hip, and the hem of each trouser leg
const SHAPES = {
  hourglass: {sh: 118, bu: 112, wa: 70, hi: 124, hem: 74},
  pear: {sh: 94, bu: 92, wa: 78, hi: 142, hem: 80},
  apple: {sh: 108, bu: 122, wa: 124, hi: 112, hem: 72},
  rectangle: {sh: 106, bu: 104, wa: 98, hi: 106, hem: 70},
  inverted: {sh: 146, bu: 124, wa: 92, hi: 92, hem: 66},
};
const X = 540, DY = 70, Y = Object.fromEntries(Object.entries({head: 560, chin: 612, neck: 640, sh: 668, bu: 760, wa: 870, hi: 968, crotch: 1040, knee: 1200, hem: 1352, foot: 1384}).map(([k, v]) => [k, v + DY]));

export function mount(el, props = defaults) {
  const p = {...defaults, ...props, colors: {...defaults.colors, ...props.colors}}, c = p.colors;
  const s = SHAPES[p.shape] ?? SHAPES.hourglass, d3 = window.d3;
  const st = stage(el, {mode: 'title', field: p.field}), {root, ink} = st;
  const k = st.H / 1920, fig = root.append('g'), body = fig.append('g');
  const line = pts => d3.line().curve(d3.curveCatmullRom.alpha(.5))(pts);

  // ---- the figure
  const wide = Math.max(s.bu, s.wa, s.hi);
  // hair behind the head
  body.append('path').attr('d', `M${X - 60} ${Y.head - 30}Q${X - 74} ${Y.sh + 40} ${X - 58} ${Y.sh + 58}L${X + 58} ${Y.sh + 58}Q${X + 74} ${Y.sh + 40} ${X + 60} ${Y.head - 30}Q${X} ${Y.head - 92} ${X - 60} ${Y.head - 30}Z`).attr('fill', c.hair);
  // arms (sleeveless): shoulder -> elbow -> hand, outside the widest point
  const arm = side => { const sx = X + side * (s.sh - 16), ex = X + side * (wide + 28), hx = X + side * (Math.max(s.hi, s.wa) + 24);
    return line([[sx, Y.sh + 12], [X + side * (Math.max(s.bu, s.sh) + 10), Y.bu], [ex, Y.wa], [hx, Y.hi + 40]]); };
  const arms = [-1, 1].map(side => body.append('path').attr('d', arm(side)).attr('fill', 'none').attr('stroke', c.skin).attr('stroke-width', 30).attr('stroke-linecap', 'round'));
  // neck and head
  body.append('rect').attr('x', X - 20).attr('y', Y.chin - 10).attr('width', 40).attr('height', Y.sh - Y.chin + 14).attr('fill', c.skin);
  body.append('ellipse').attr('cx', X).attr('cy', Y.head).attr('rx', 46).attr('ry', 56).attr('fill', c.skin);
  body.append('path').attr('d', `M${X - 50} ${Y.head - 4}Q${X - 46} ${Y.head - 66} ${X} ${Y.head - 66}Q${X + 52} ${Y.head - 64} ${X + 52} ${Y.head + 4}Q${X + 30} ${Y.head - 40} ${X - 50} ${Y.head - 4}Z`).attr('fill', c.hair);
  const hoops = [-1, 1].map(side => body.append('circle').attr('cx', X + side * 47).attr('cy', Y.head + 22).attr('r', 9).attr('fill', 'none').attr('stroke', c.gold).attr('stroke-width', 4));
  // the jumpsuit: bodice + wide trousers as one outline
  const L = (dx, y) => [X - dx, y], R = (dx, y) => [X + dx, y];
  const leftSide = line([L(s.sh - 22, Y.sh), L(s.sh, Y.sh + 18), L(s.bu, Y.bu), L(s.wa, Y.wa), L(s.hi, Y.hi), L(s.hi + 4, Y.crotch), L(s.hi * .5 + s.hem * .7, Y.knee), L(s.hem + 26, Y.hem)]);
  const outline = leftSide + `L${X - 12} ${Y.hem}L${X - 6} ${Y.crotch + 14}L${X + 6} ${Y.crotch + 14}L${X + 12} ${Y.hem}L${X + s.hem + 26} ${Y.hem}`
    + line([R(s.hem + 26, Y.hem), R(s.hi * .5 + s.hem * .7, Y.knee), R(s.hi + 4, Y.crotch), R(s.hi, Y.hi), R(s.wa, Y.wa), R(s.bu, Y.bu), R(s.sh, Y.sh + 18), R(s.sh - 22, Y.sh)]).replace(/^M/, 'L') + 'Z';
  const suit = body.append('path').attr('d', outline).attr('fill', c.suit);
  // stand collar, placket, waist seam, pleats, leg seam shadow
  const collar = body.append('path').attr('d', `M${X - 30} ${Y.sh - 8}L${X} ${Y.sh + 62}L${X + 30} ${Y.sh - 8}`).attr('fill', c.skin).attr('stroke', c.suitDark).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  stroke(body, `M${X} ${Y.sh + 62}V${Y.crotch - 20}`, c.suitDark, 3);
  stroke(body, `M${X - s.wa} ${Y.wa}H${X + s.wa}`, c.suitDark, 3).attr('opacity', .7);
  [-1, 1].forEach(side => stroke(body, `M${X + side * s.wa * .45} ${Y.wa + 4}l${side * 4} 70`, c.suitDark, 3).attr('opacity', .6));
  // mules
  [-1, 1].forEach(side => body.append('path').attr('d', `M${X + side * (s.hem * .5 + 10) - 22} ${Y.hem}h44l6 ${Y.foot - Y.hem}h-56z`).attr('fill', c.suitDark));
  // the bag in the crook of one arm
  const bx = X - wide - 58, by = Y.wa - 30;
  body.append('path').attr('d', `M${bx - 46} ${by}Q${bx} ${by - 22} ${bx + 46} ${by}L${bx + 54} ${by + 92}Q${bx} ${by + 112} ${bx - 54} ${by + 92}Z`).attr('fill', c.bag);
  body.append('path').attr('d', `M${bx - 26} ${by - 6}Q${bx} ${by - 64} ${bx + 26} ${by - 6}`).attr('fill', 'none').attr('stroke', c.bag).attr('stroke-width', 7);

  // ---- the fix, drawn on top
  const fixG = fig.append('g'); let fixDraw = () => {};
  const waistW = s.wa + 4;
  if (p.fix === 'belt' || p.fix === 'wide-belt') {
    const h = p.fix === 'belt' ? 16 : 40, belt = fixG.append('rect').attr('x', X - waistW).attr('y', Y.wa - h / 2).attr('height', h).attr('fill', c.bag);
    const buckle = fixG.append('rect').attr('x', X - h * .6).attr('y', Y.wa - h * .7).attr('width', h * 1.2).attr('height', h * 1.4).attr('fill', 'none').attr('stroke', c.gold).attr('stroke-width', 5);
    fixDraw = q => { belt.attr('width', 2 * waistW * glide(q)); buckle.attr('opacity', fade(q, .7, .3)); };
  } else if (p.fix === 'jacket') {
    const jw = s.sh + 22, path = `M${X - jw} ${Y.sh + 6}Q${X - jw - 10} ${Y.sh + 70} ${X - s.bu - 26} ${Y.wa - 16}L${X - 34} ${Y.wa - 16}L${X - 30} ${Y.sh + 10}L${X - 52} ${Y.sh - 10}Z`;
    const halves = [1, -1].map(side => fixG.append('path').attr('d', path).attr('transform', side < 0 ? `translate(${2 * X} 0) scale(-1 1)` : null).attr('fill', c.jacket));
    const sleeves = [-1, 1].map(side => fixG.append('path').attr('d', arm(side)).attr('fill', 'none').attr('stroke', c.jacket).attr('stroke-width', 40).attr('stroke-linecap', 'round'));
    fixDraw = q => { const e = glide(q); halves.forEach(h => h.attr('opacity', e)); sleeves.forEach(sl => { sl.attr('opacity', e); draw(sl, e); }); };
  } else if (p.fix === 'deep-v') {
    const v = fixG.append('path').attr('fill', c.skin).attr('stroke', c.suitDark).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
    fixDraw = q => { const e = glide(q), depth = 62 + 70 * e, w = 30 + 22 * e; v.attr('d', `M${X - w} ${Y.sh - 8}L${X} ${Y.sh + depth}L${X + w} ${Y.sh - 8}Z`).attr('opacity', clamp(q * 4)); };
  } else if (p.fix === 'cap-sleeve') {
    const caps = [-1, 1].map(side => fixG.append('path').attr('d', `M${X + side * (s.sh - 30)} ${Y.sh - 2}Q${X + side * (s.sh + 30)} ${Y.sh + 4} ${X + side * (s.sh + 22)} ${Y.sh + 64}Q${X + side * (s.sh - 6)} ${Y.sh + 56} ${X + side * (s.sh - 18)} ${Y.sh + 40}Z`).attr('fill', c.suit).attr('stroke', c.suitDark).attr('stroke-width', 3));
    const legs = [-1, 1].map(side => fixG.append('path').attr('fill', c.suit));
    fixDraw = q => { const e = glide(q); caps.forEach(cp => cp.attr('opacity', e)); legs.forEach((lg, i) => { const side = i ? 1 : -1, grow = 34 * e;
      lg.attr('d', `M${X + side * (s.hi * .5 + s.hem * .7)} ${Y.knee}L${X + side * (s.hem + 26 + grow)} ${Y.hem}L${X + side * (s.hem + 10)} ${Y.hem}Z`).attr('opacity', e); }); };
  } else if (p.fix === 'cuff') {
    const cuffs = [-1, 1].map(side => fixG.append('rect').attr('x', X + side * (s.hem * .5 + 10) - (s.hem * .5 + 18)).attr('y', Y.hem - 34).attr('width', s.hem + 36).attr('height', 34).attr('fill', c.suitDark));
    fixDraw = q => cuffs.forEach(cf => cf.attr('opacity', glide(q)));
  }

  // ---- accent guides: shoulders, waist, hips
  const guides = fig.append('g'), marks = [['sh', Y.sh + 18, s.sh], ['wa', Y.wa, s.wa], ['hi', Y.hi, s.hi]].map(([id, y, hw], i) => {
    const l = stroke(guides, `M${X - hw - 40} ${y}H${X + hw + 40}`, ink.accent, 3).attr('stroke-dasharray', '10 9');
    const ends = [-1, 1].map(side => dot(guides, X + side * (hw + 40), y, 7, ink.accent));
    return {l, ends, i};
  });
  const shape = fig.append('path').attr('d', line([[X - s.sh - 40, Y.sh + 18], [X - s.wa - 40, Y.wa], [X - s.hi - 40, Y.hi]]) + line([[X + s.hi + 40, Y.hi], [X + s.wa + 40, Y.wa], [X + s.sh + 40, Y.sh + 18]]).replace(/^M/, 'M'))
    .attr('fill', 'none').attr('stroke', ink.accent).attr('stroke-width', 2).attr('opacity', .55);

  // ---- type: counter small print, the shape's name, tips
  const top = 290;
  const kicker = label(root, X, top + 40, `Body shape ${String(p.index).padStart(2, '0')} / ${String(p.of).padStart(2, '0')}`, {size: 22, anchor: 'middle', color: ink.dim});
  const name = String(p.name), size = wordFit(name, 880, 150, 'wide');
  const title = word(root, name, X, top + 80 + size * .74, size, {face: 'wide', color: ink.head});
  const tips = p.tips.map((tp, i) => {
    const y = top + 80 + size * .74 + 78 + i * 60, tg = root.append('g'), str = String(tp.text).toUpperCase();
    const tx = txt(tg, X + 14, y, str, {size: 34, role: 'bold', anchor: 'middle', color: ink.head});
    const half = (tx.node().getComputedTextLength?.() || str.length * 20) / 2, mark = dot(tg, X - half - 14, y - 12, 7, ink.accent);
    const bar = {set() {}, node: null};
    return {tp, bar, tx, mark};
  });
  function W2() { return 1080; }

  return {
    seek(t) {
      st.tick(t);
      const out = leave(t, p.life, .25), rise = glide(span(t, 0, .5));
      fig.attr('opacity', clamp(rise * 1.5) * (1 - out));
      about(fig, X, Y.foot, (.96 + .04 * rise) * drift(t, .02, 6) * (p.tips.length > 2 ? .9 : 1)).attr('opacity', clamp(rise * 1.5) * (1 - out));
      kicker.attr('opacity', fade(t, .05, .3) * (1 - out));
      title.set(t, p.nameAt, out);
      marks.forEach(({l, ends, i}) => { const q = glide(span(t, p.guideAt + i * .12, .35)); draw(l, q); l.attr('opacity', (1 - out) * (1 - .55 * fade(t, p.fixAt, .4))); ends.forEach(e => e.attr('opacity', q * (1 - out))); });
      draw(shape, glide(span(t, p.guideAt + .3, .5))); shape.attr('opacity', .55 * (1 - out) * (1 - .6 * fade(t, p.fixAt, .4)));
      fixDraw(span(t, p.fixAt, .5)); fixG.attr('opacity', 1 - out);
      tips.forEach(({tp, mark, tx}) => { const q = glide(span(t, tp.at, .3)); mark.attr('opacity', clamp(q * 1.4) * (1 - out)); tx.attr('opacity', clamp(q * 1.4) * (1 - out)).attr('transform', `translate(0 ${(1 - q) * 14})`); });
    },
  };
}
