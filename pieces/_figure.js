// The base figure for every body-shape episode: ONE woman of about 55 (elegant, kind, calm, a chic brunette bob), front
// view, neutral pose, the same height and scale for every shape. Only the body's widths change with the shape, and
// only the clothes change between beats: the face, hair, pose and body are drawn by the same code every time.
// Fashion-sketch style: fine warm-ink outlines over soft flat fills, nothing heavy or cartoonish.
//
// figure(g, {shape, outfit, palette}) draws into a d3 group in local units: x = 0 is the centre line, y = 0 the top
// of the head, the feet end at y = 1000. Scale and place it with a transform on the group.
// Shapes take the user's ratios (shoulder : waist : hip, same scale for all). Outfits are named; add new ones to
// OUTFITS (each gets the body geometry G and draws over the base).

export const SHAPES = {
  apple:     {label: 'Apple',             sh: 1.0,  wa: 1.1,  hi: 0.95, bu: 1.08, thigh: 0.9,  leg: 0.88, arm: 0.9},
  pear:      {label: 'Pear',              sh: 0.85, wa: 0.75, hi: 1.15, bu: 0.86, thigh: 1.06, leg: 1.0,  arm: 0.95},
  hourglass: {label: 'Hourglass',         sh: 1.0,  wa: 0.7,  hi: 1.0,  bu: 1.02, thigh: 1.0,  leg: 1.0,  arm: 1.0},
  rectangle: {label: 'Rectangle',         sh: 1.0,  wa: 0.95, hi: 1.0,  bu: 0.97, thigh: 0.95, leg: 0.95, arm: 0.95},
  inverted:  {label: 'Inverted Triangle', sh: 1.2,  wa: 0.85, hi: 0.85, bu: 1.04, thigh: 0.88, leg: 0.88, arm: 1.0},
};
export const INK = '#2E2A27';
const U = 104;                         // half the shoulder width at ratio 1.0, in figure units
const Y = {top: 0, eye: 64, chin: 132, neck: 178, sh: 222, pit: 262, bu: 300, ub: 345, wa: 395, hi: 488, crotch: 548, thigh: 640, knee: 752, calf: 835, ankle: 962, foot: 1000};
export const FIGURE_Y = Y;
const SKIN = '#EBCDB6', SKIN_SHADE = '#D9B49A', HAIR = '#4A3428', HAIR_SHADE = '#36261D', LIP = '#B9787A', BASE = '#D6CDBF', BASE_SHADE = '#C4BAAB';

/** The body's geometry for a shape: widths in figure units and the outline points. */
export function geometry(shape) {
  const s = SHAPES[shape] ?? SHAPES.apple;
  const sh = s.sh * U, wa = s.wa * U, hi = s.hi * U, bu = s.bu * U;
  const c = hi * .5, thw = hi * .5 * s.thigh, k = s.leg;
  const widest = Math.max(sh, bu, wa, hi);
  // left side, top to ankle (x negative); then the inner leg back up to the crotch
  const outer = [[-21, Y.neck], [-sh * .74, Y.sh - 22], [-sh, Y.sh + 2], [-Math.min(sh, bu) * .99, Y.pit], [-bu, Y.bu], [-(bu + wa) / 2, Y.ub], [-wa, Y.wa],
    [-(wa + hi) / 2 - (s.hi > s.wa ? 4 : 0), (Y.wa + Y.hi) / 2], [-hi, Y.hi], [-Math.max(hi * .985, c + thw * .98), Y.crotch], [-(c + thw * .86), Y.thigh], [-(c + 40 * k), Y.knee], [-(c + 42 * k), Y.calf], [-(c + 19 * k), Y.ankle]];
  const inner = [[-(c - 17 * k), Y.ankle], [-(c - 30 * k), Y.calf], [-(c - 25 * k), Y.knee], [-Math.max(4, c - thw * .86), Y.thigh], [-3, Y.crotch + 6], [0, Y.crotch]];
  const arm = side => {
    const shoulder = [side * (sh - 14), Y.sh + 14], elbow = [side * Math.max(sh - 4, bu + 22, wa + 26), Y.wa + 8], wrist = [side * Math.max(sh - 10, wa + 22, hi + 22), Y.hi + 70];
    return {shoulder, elbow, wrist, hand: [wrist[0] + side * 2, wrist[1] + 46], upper: 30 * s.arm, fore: 24 * s.arm};
  };
  return {s, shape, sh, wa, hi, bu, c, thw, k, widest, outer, inner, arm, Y};
}

/** A smooth closed outline of the body (mirrored), optionally cut to the stretch between y0 and y1. */
export function bodyPath(G, d3, {from = 0} = {}) {
  const line = d3.line().curve(d3.curveCatmullRom.alpha(.5));
  const outer = G.outer.slice(from), left = line(outer) + line(G.inner).replace(/^M/, 'L');
  const mirror = pts => pts.map(([x, y]) => [-x, y]).reverse();
  return left + line([[0, Y.crotch], ...mirror(G.inner)]).replace(/^M/, 'L') + line(mirror(outer)).replace(/^M/, 'L') + 'Z';
}

// a limb drawn as an ink outline under a fill (fine outline, tapered by segment)
function limb(g, pts, widths, fill, {ink = INK, line = 2.2} = {}) {
  for (let i = 0; i < pts.length - 1; i++) g.append('line').attr('x1', pts[i][0]).attr('y1', pts[i][1]).attr('x2', pts[i + 1][0]).attr('y2', pts[i + 1][1]).attr('stroke', ink).attr('stroke-width', widths[i] + line * 2).attr('stroke-linecap', 'round');
  for (let i = 0; i < pts.length - 1; i++) g.append('line').attr('x1', pts[i][0]).attr('y1', pts[i][1]).attr('x2', pts[i + 1][0]).attr('y2', pts[i + 1][1]).attr('stroke', fill).attr('stroke-width', widths[i]).attr('stroke-linecap', 'round');
}
export const sleeve = (g, G, side, fill, {extra = 8, to = 'wrist', ink = INK} = {}) => {
  const a = G.arm(side), end = to === 'elbow' ? a.elbow : a.wrist;
  limb(g, to === 'elbow' ? [a.shoulder, end] : [a.shoulder, a.elbow, end], [a.upper + extra, a.fore + extra], fill, {ink});
};

/** The head: face, silver bob, earrings (gold hoops by default). Same every time. */
function head(g, {earrings = '#B99042'} = {}) {
  // back of the bob
  g.append('path').attr('d', 'M-60 40 C-66 92 -64 126 -60 146 C-56 152 -48 150 -44 146 L44 146 C48 150 56 152 60 146 C64 126 66 92 60 40 C50 2 -50 2 -60 40Z').attr('fill', HAIR_SHADE).attr('stroke', INK).attr('stroke-width', 1.4);
  // neck
  g.append('path').attr('d', `M-17 118 L-19 ${Y.neck + 4} Q0 ${Y.neck + 14} 19 ${Y.neck + 4} L17 118Z`).attr('fill', SKIN).attr('stroke', INK).attr('stroke-width', 1.8);
  g.append('path').attr('d', `M-15 ${Y.neck - 22} Q0 ${Y.neck - 12} 15 ${Y.neck - 22}`).attr('fill', 'none').attr('stroke', SKIN_SHADE).attr('stroke-width', 2);
  // face
  g.append('path').attr('d', 'M-44 62 C-46 20 -26 4 0 4 C26 4 46 20 44 62 C43 92 30 122 0 134 C-30 122 -43 92 -44 62Z').attr('fill', SKIN).attr('stroke', INK).attr('stroke-width', 2);
  // ears just showing, with hoops
  [-1, 1].forEach(s => { g.append('path').attr('d', `M${s * 43} 66 q${s * 9} 4 ${s * 4} 20`).attr('fill', SKIN).attr('stroke', INK).attr('stroke-width', 1.6);
    g.append('circle').attr('cx', s * 45).attr('cy', 96).attr('r', 7).attr('fill', 'none').attr('stroke', earrings).attr('stroke-width', 3); });
  // brows, calm eyes with lids, lashes
  [-1, 1].forEach(s => {
    g.append('path').attr('d', `M${s * 9} 50 Q${s * 20} 44 ${s * 32} 49`).attr('fill', 'none').attr('stroke', '#6E6863').attr('stroke-width', 2.6).attr('stroke-linecap', 'round');
    g.append('path').attr('d', `M${s * 10} 66 Q${s * 20} 59 ${s * 30} 65 Q${s * 20} 70 ${s * 10} 66Z`).attr('fill', '#FFFFFF').attr('stroke', INK).attr('stroke-width', 1.4);
    g.append('circle').attr('cx', s * 20).attr('cy', 65.3).attr('r', 3.6).attr('fill', '#5B4A3F');
    g.append('path').attr('d', `M${s * 9} 65 Q${s * 20} 57 ${s * 31} 64`).attr('fill', 'none').attr('stroke', INK).attr('stroke-width', 2.2).attr('stroke-linecap', 'round');
    g.append('path').attr('d', `M${s * 12} 71 Q${s * 20} 74 ${s * 28} 70`).attr('fill', 'none').attr('stroke', SKIN_SHADE).attr('stroke-width', 1.2);   // a soft line under the eye
    g.append('ellipse').attr('cx', s * 24).attr('cy', 92).attr('rx', 10).attr('ry', 6).attr('fill', '#E2A08F').attr('opacity', .28);   // warmth on the cheek
  });
  // nose, a soft smile line, lips with a gentle smile
  g.append('path').attr('d', 'M2 70 Q4 88 -1 96 Q3 100 8 97').attr('fill', 'none').attr('stroke', SKIN_SHADE).attr('stroke-width', 2).attr('stroke-linecap', 'round');
  [-1, 1].forEach(s => g.append('path').attr('d', `M${s * 15} 98 Q${s * 19} 108 ${s * 16} 116`).attr('fill', 'none').attr('stroke', SKIN_SHADE).attr('stroke-width', 1.2).attr('opacity', .7));
  g.append('path').attr('d', 'M-13 111 Q-6 107 0 109 Q6 107 13 111 Q6 113 0 113 Q-6 113 -13 111Z').attr('fill', '#A9676A');
  g.append('path').attr('d', 'M-13 111 Q0 122 13 111 Q0 115 -13 111Z').attr('fill', LIP);
  g.append('path').attr('d', 'M-14 110.5 Q0 115 14 110.5').attr('fill', 'none').attr('stroke', '#7F4C4E').attr('stroke-width', 1.1);
  // the bob in front: side part on her right, swept across the forehead, ends just above the jaw line
  g.append('path').attr('d', 'M-8 2 C-40 2 -58 22 -60 54 C-62 92 -58 128 -52 146 C-46 150 -40 146 -38 138 C-40 112 -42 84 -38 58 C-32 36 -14 30 8 34 C30 38 40 48 42 62 C44 92 42 120 40 140 C44 150 54 150 58 144 C64 120 66 84 62 52 C58 18 34 0 -8 2Z').attr('fill', HAIR).attr('stroke', INK).attr('stroke-width', 1.8);
  [['M-6 4 C-30 10 -46 34 -50 70 C-52 100 -50 124 -46 142'], ['M4 8 C30 14 48 34 52 68 C54 98 52 122 50 140'], ['M-14 8 C-28 20 -36 40 -40 64'], ['M10 12 C26 22 38 36 44 56'], ['M-4 30 C14 28 30 36 38 50']]
    .forEach(([d], i) => g.append('path').attr('d', d).attr('fill', 'none').attr('stroke', i < 2 ? HAIR_SHADE : '#FFFFFF').attr('stroke-width', i < 2 ? 1.6 : 2).attr('opacity', i < 2 ? .9 : .7).attr('stroke-linecap', 'round'));
}

const linear = (defs, id, stops, x2 = 1, y2 = 0) => { const gr = defs.append('linearGradient').attr('id', id).attr('x1', 0).attr('y1', 0).attr('x2', x2).attr('y2', y2); stops.forEach(([o, c]) => gr.append('stop').attr('offset', o).attr('stop-color', c)); return `url(#${id})`; };
let uid = 0;

/**
 * Draw the base figure in an outfit. Returns {G, layers: {body, outfit, head}} so a piece can fade the outfit alone.
 * outfit: 'base' (a fitted stone base layer: the shape reads clearly), 'outline' (only a dotted outline of the body),
 * or a name in OUTFITS.
 */
export function figure(g, {shape = 'apple', outfit = 'base', palette = {}, d3 = window.d3, defs} = {}) {
  const G = geometry(shape), id = `fg${++uid}`, svgDefs = defs ?? d3.select(g.node().ownerSVGElement).select('defs');
  const ctx = {G, d3, defs: svgDefs, id, palette, INK, SKIN, linear: (name, stops, x2, y2) => linear(svgDefs, `${id}-${name}`, stops, x2, y2)};
  const body = g.append('g'), outfitG = g.append('g'), headG = g.append('g');
  if (outfit === 'outline') {
    body.append('path').attr('d', bodyPath(G, d3)).attr('fill', 'none').attr('stroke', palette.accent ?? '#B99042').attr('stroke-width', 3).attr('stroke-dasharray', '2 9').attr('stroke-linecap', 'round');
    [-1, 1].forEach(side => { const a = G.arm(side); body.append('path').attr('d', d3.line().curve(d3.curveCatmullRom)([a.shoulder, a.elbow, a.wrist, a.hand])).attr('fill', 'none').attr('stroke', palette.accent ?? '#B99042').attr('stroke-width', 3).attr('stroke-dasharray', '2 9').attr('stroke-linecap', 'round'); });
    body.append('ellipse').attr('cx', 0).attr('cy', 70).attr('rx', 46).attr('ry', 66).attr('fill', 'none').attr('stroke', palette.accent ?? '#B99042').attr('stroke-width', 3).attr('stroke-dasharray', '2 9').attr('stroke-linecap', 'round');
    return {G, layers: {body, outfit: outfitG, head: headG}};
  }
  // the body in its base layer (legs and torso), arms and hands in skin
  body.append('path').attr('d', bodyPath(G, d3)).attr('fill', BASE).attr('stroke', INK).attr('stroke-width', 2.2).attr('stroke-linejoin', 'round');
  body.append('path').attr('d', `M-40 ${Y.neck + 4} Q0 ${Y.sh + 34} 40 ${Y.neck + 4} L21 ${Y.neck} L-21 ${Y.neck}Z`).attr('fill', SKIN).attr('stroke', INK).attr('stroke-width', 1.6);   // scoop neckline
  [-1, 1].forEach(side => body.append('path').attr('d', `M${side * G.bu * .2} ${Y.bu + 16} Q${side * G.bu * .55} ${Y.bu + 30} ${side * G.bu * .86} ${Y.bu + 6}`).attr('fill', 'none').attr('stroke', BASE_SHADE).attr('stroke-width', 2));   // bust
  body.append('path').attr('d', `M${-G.wa * .9} ${Y.wa} Q0 ${Y.wa + 10} ${G.wa * .9} ${Y.wa}`).attr('fill', 'none').attr('stroke', BASE_SHADE).attr('stroke-width', 1.6).attr('opacity', .7);     // natural waist
  [-1, 1].forEach(side => body.append('path').attr('d', `M${side * (G.c - 8)} ${Y.knee - 6} q${side * 6} 8 0 16`).attr('fill', 'none').attr('stroke', BASE_SHADE).attr('stroke-width', 1.6));
  [-1, 1].forEach(side => { const a = G.arm(side); limb(body, [a.shoulder, a.elbow, a.wrist], [a.upper, a.fore], SKIN);
    body.append('ellipse').attr('cx', a.hand[0]).attr('cy', a.hand[1] - 18).attr('rx', 12).attr('ry', 24).attr('fill', SKIN).attr('stroke', INK).attr('stroke-width', 1.8); });
  // feet: low pointed flats in the base colour
  [-1, 1].forEach(side => body.append('path').attr('d', `M${side * G.c - 16} ${Y.ankle - 2} Q${side * G.c} ${Y.ankle - 8} ${side * G.c + 16} ${Y.ankle - 2} L${side * G.c + 13} ${Y.foot - 8} Q${side * G.c + 4} ${Y.foot + 12} ${side * G.c} ${Y.foot + 14} Q${side * G.c - 4} ${Y.foot + 12} ${side * G.c - 13} ${Y.foot - 8}Z`).attr('fill', palette.shoe ?? '#BFB4A4').attr('stroke', INK).attr('stroke-width', 1.8));
  if (outfit !== 'base' && OUTFITS[outfit]) OUTFITS[outfit](outfitG, ctx);
  head(headG, {earrings: palette.gold ?? '#B99042'});
  return {G, layers: {body, outfit: outfitG, head: headG}};
}

// ---------------------------------------------------------------- outfits (only the clothes change)
const curve = (d3, pts) => d3.line().curve(d3.curveCatmullRom.alpha(.5))(pts);
const mirror = pts => pts.map(([x, y]) => [-x, y]).reverse();
const closed = (d3, left) => curve(d3, left) + curve(d3, mirror(left)).replace(/^M/, 'L') + 'Z';

export const OUTFITS = {
  // Episode 1, TREND (pyjama dressing, the runway version): a striped shirt tucked in, a belt across the middle,
  // skin-tight satin trousers. On an apple shape the belt cuts the midsection and the tight leg narrows the base.
  'pyjama-trend'(g, {G, d3, linear}) {
    const {Y: y} = G, satin = linear('mint', [[0, '#93BBA9'], [.35, '#C3E0D3'], [.46, '#EEF7F2'], [.6, '#C3E0D3'], [1, '#93BBA9']]);
    const stripes = g.append('defs').append('pattern').attr('id', `st${++uid}`).attr('width', 20).attr('height', 20).attr('patternUnits', 'userSpaceOnUse');
    stripes.append('rect').attr('width', 20).attr('height', 20).attr('fill', '#F4EFE3'); stripes.append('rect').attr('width', 7).attr('height', 20).attr('fill', '#3F6A50');
    const stripe = `url(#${stripes.attr('id')})`;
    // trousers: the body from the waist down, skin tight, ankle length
    g.append('path').attr('d', bodyPath(G, d3, {from: 6})).attr('fill', satin).attr('stroke', INK).attr('stroke-width', 2.2);
    // shirt tucked in: shoulders to the waistband, close over the bust and middle, collar buttoned up
    const shirt = [[-24, y.neck - 2], [-G.sh * .74, y.sh - 20], [-(G.sh + 3), y.sh + 3], [-(Math.min(G.sh, G.bu) + 2), y.pit], [-(G.bu + 3), y.bu], [-((G.bu + G.wa) / 2 + 3), y.ub], [-(G.wa + 3), y.wa + 4]];
    g.append('path').attr('d', closed(d3, shirt)).attr('fill', stripe).attr('stroke', INK).attr('stroke-width', 2.2);
    [-1, 1].forEach(side => sleeve(g, G, side, stripe, {extra: 10}));
    [-1, 1].forEach(side => g.append('path').attr('d', `M${side * 2} ${y.neck + 2} L${side * 26} ${y.neck - 6} L${side * 30} ${y.neck + 22} Z`).attr('fill', '#F4EFE3').attr('stroke', INK).attr('stroke-width', 1.8));
    g.append('path').attr('d', `M0 ${y.neck + 6} V${y.wa - 6}`).attr('stroke', INK).attr('stroke-width', 1.4);
    // the belt, right across the fullest part
    g.append('rect').attr('x', -(G.wa + 4)).attr('y', y.wa - 12).attr('width', 2 * G.wa + 8).attr('height', 24).attr('fill', '#151515').attr('stroke', INK).attr('stroke-width', 1.4);
    g.append('rect').attr('x', -15).attr('y', y.wa - 16).attr('width', 30).attr('height', 32).attr('fill', 'none').attr('stroke', '#B99042').attr('stroke-width', 4);
    // cream mules
    [-1, 1].forEach(side => g.append('path').attr('d', `M${side * G.c - 18} ${y.ankle + 6} h36 l-4 ${y.foot - y.ankle + 6} q-14 10 -28 0z`).attr('fill', '#EFE9DC').attr('stroke', INK).attr('stroke-width', 1.8));
  },
  // Episode 1, HER STYLE: one colour head to toe; fluid wide-leg trousers; the shirt untucked, skimming, open in a V;
  // satin catching the light by the face; a long robe coat falling open and straight from shoulder to knee.
  'pyjama-her'(g, {G, d3, linear}) {
    const {Y: y} = G, W = G.widest;
    const satin = linear('rose', [[0, '#A8476D'], [.3, '#C25A82'], [.45, '#E59BB8'], [.6, '#C25A82'], [1, '#A8476D']]);
    const coat = linear('coat', [[0, '#8E3A5D'], [.5, '#B2507A'], [1, '#8E3A5D']]);
    const light = '#EFB3C9';
    // wide-leg trousers, falling straight from the hip to the floor
    [-1, 1].forEach(side => {
      g.append('path').attr('d', `M${side * 3} ${y.hi - 30} L${side * (G.hi + 8)} ${y.hi - 30} L${side * (G.hi + 22)} ${y.foot - 6} L${side * 8} ${y.foot - 6} L${side * 5} ${y.crotch + 8} Z`).attr('fill', satin).attr('stroke', INK).attr('stroke-width', 2.2).attr('stroke-linejoin', 'round');
      [.35, .7].forEach(f => g.append('path').attr('d', `M${side * (G.hi * f + 6)} ${y.crotch + 20} L${side * (G.hi * f + 12)} ${y.foot - 12}`).attr('stroke', '#8E3A5D').attr('stroke-width', 1.4).attr('opacity', .6));
    });
    // gold mules under the hem
    [-1, 1].forEach(side => g.append('path').attr('d', `M${side * (G.hi * .55) - 16} ${y.foot - 8} h32 l-4 20 q-12 8 -24 0z`).attr('fill', '#B99042').attr('stroke', INK).attr('stroke-width', 1.6));
    // the shirt: skims straight down past the hip (no pull at the middle), open in a deep V
    const hem = y.hi + 70, sideX = W + 8;
    const shirt = [[-26, y.neck - 2], [-G.sh * .74, y.sh - 20], [-(G.sh + 4), y.sh + 4], [-(Math.max(G.sh, G.bu) + 6), y.pit + 10], [-sideX, y.bu + 40], [-sideX, y.wa + 20], [-(sideX + 4), hem]];
    g.append('path').attr('d', curve(d3, shirt) + `L${-(sideX + 4) * .5} ${hem + 10} L0 ${hem + 6} L${(sideX + 4) * .5} ${hem + 10}` + curve(d3, mirror(shirt)).replace(/^M/, 'L') + 'Z').attr('fill', satin).attr('stroke', INK).attr('stroke-width', 2.2);
    g.append('path').attr('d', `M-30 ${y.neck - 2} L0 ${y.bu + 6} L30 ${y.neck - 2} Z`).attr('fill', '#EBCDB6').attr('stroke', INK).attr('stroke-width', 1.8);
    // satin collar catching the light, up by the face
    [-1, 1].forEach(side => g.append('path').attr('d', `M${side * 30} ${y.neck - 4} L${side * 3} ${y.bu + 2} L${side * 26} ${y.pit + 8} L${side * 62} ${y.sh - 12} Z`).attr('fill', light).attr('stroke', INK).attr('stroke-width', 1.6));
    // the robe coat: open, each front falling straight from the shoulder to the knee
    const knee = y.knee + 20, outerX = W + 14, innerX = Math.max(46, W * .5);
    [-1, 1].forEach(side => {
      const d = `M${side * (G.sh * .7)} ${y.sh - 16} L${side * (G.sh + 10)} ${y.sh + 4} L${side * outerX} ${y.pit + 40} L${side * (outerX + 4)} ${knee} L${side * innerX} ${knee} L${side * innerX} ${y.wa} L${side * 34} ${y.bu - 30} Z`;
      g.append('path').attr('d', d).attr('fill', coat).attr('stroke', INK).attr('stroke-width', 2.2).attr('stroke-linejoin', 'round');
      // the shawl edge: one long light line from the neck down (the vertical line, and shine near the face)
      g.append('path').attr('d', `M${side * 34} ${y.bu - 30} L${side * innerX} ${y.wa} L${side * innerX} ${knee}`).attr('fill', 'none').attr('stroke', light).attr('stroke-width', 9).attr('stroke-linecap', 'round');
      g.append('path').attr('d', `M${side * (G.sh * .7)} ${y.sh - 16} L${side * 34} ${y.bu - 30}`).attr('fill', 'none').attr('stroke', light).attr('stroke-width', 12).attr('stroke-linecap', 'round');
      // the tie, left loose and hanging at the side seam
      g.append('path').attr('d', `M${side * (outerX - 2)} ${y.wa + 10} q${side * 8} 80 ${side * -4} 170`).attr('fill', 'none').attr('stroke', '#B2507A').attr('stroke-width', 10).attr('stroke-linecap', 'round');
      // coat sleeves, straight and easy
      sleeve(g, G, side, '#A8476D', {extra: 12});
    });
  },
};
