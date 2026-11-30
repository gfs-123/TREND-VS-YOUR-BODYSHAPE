import {label, txt, glyphs, pose, glide, span, clamp, easeInOut, fade, leave, drift} from '../../kit.js';

// One outfit on a kind, illustrated apple-shape figure (a fuller middle, slimmer legs, soft rounded shoulders),
// on a flat paper field. look 'runway': a striped shirt tucked into tight satin trousers with a belt at the middle.
// look 'her': one colour head to toe, a fluid wide-leg trouser, the shirt worn loose and open at the neck, satin
// shine up by the face, and a long robe coat over it. A tag pill (TREND / HER STYLE), an optional headline, and
// notes [{text, at, px, py, side}] that ring a detail and run a fine line out to a label. Colours all come from
// props. Pure in t.
export const meta = {duration: 7, live: true};
export const defaults = {
  look: 'runway', tag: 'Trend', tagDark: true, title: '', titleAt: .35, notes: [], top: 280,
  paper: '#F6F1E7', ink: '#111111', accent: '#B99042',
  skin: '#C98F6E', hair: '#2A211D',
  runway: {stripe: '#3F6A50', ground: '#F4EFE3', satin: '#BFDCCF', satinShade: '#93BBA9', belt: '#111111', shoe: '#EFE9DC'},
  her: {satin: '#C25A82', shade: '#9E3F66', light: '#EBA9C2', shoe: '#B99042'},
};

const W = 1080, X = 540, Y = {head: 650, chin: 700, sh: 750, bu: 840, wa: 940, hi: 1030, crotch: 1100, knee: 1240, ankle: 1392, foot: 1422};
// apple: fuller through the bust and middle, slimmer hips and legs
const S = {sh: 112, bu: 128, wa: 134, hi: 120};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props, runway: {...defaults.runway, ...props.runway}, her: {...defaults.her, ...props.her}}, d3 = window.d3;
  el.style.background = p.paper;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} 1920`).attr('preserveAspectRatio', 'xMidYMid slice').style('position', 'absolute').style('inset', 0).style('width', '100%').style('height', '100%');
  svg.append('rect').attr('width', W).attr('height', 1920).attr('fill', p.paper);
  const defs = svg.append('defs'), id = 'lf' + Math.round(Math.abs(Math.sin(p.top + p.look.length) * 1e6));
  const curve = pts => d3.line().curve(d3.curveCatmullRom.alpha(.5))(pts);
  const sheen = (name, a, b, c) => { const g = defs.append('linearGradient').attr('id', `${id}-${name}`).attr('x1', 0).attr('x2', 1).attr('y1', 0).attr('y2', 0);
    [[0, a], [.32, b], [.42, c], [.58, b], [1, a]].forEach(([o, col]) => g.append('stop').attr('offset', o).attr('stop-color', col)); return `url(#${id}-${name})`; };

  const fig = svg.append('g'), body = fig.append('g');
  const L = (dx, y) => [X - dx, y], R = (dx, y) => [X + dx, y];
  const mirror = pts => pts.map(([x, y]) => [2 * X - x, y]).reverse();
  const shape = (left, fill) => body.append('path').attr('d', curve(left) + curve(mirror(left)).replace(/^M/, 'L') + 'Z').attr('fill', fill);
  const armPath = side => curve([[X + side * (S.sh - 14), Y.sh + 14], [X + side * (S.bu + 12), Y.bu + 10], [X + side * (S.wa + 22), Y.wa + 10], [X + side * (S.hi + 18), Y.hi + 50]]);

  // hair (long, centre parted) behind everything
  body.append('path').attr('d', `M${X - 58} ${Y.head - 20}Q${X - 80} ${Y.sh + 60} ${X - 66} ${Y.sh + 96}L${X + 66} ${Y.sh + 96}Q${X + 80} ${Y.sh + 60} ${X + 58} ${Y.head - 20}Q${X} ${Y.head - 96} ${X - 58} ${Y.head - 20}Z`).attr('fill', p.hair);

  if (p.look === 'runway') {
    const c = p.runway;
    const stripes = defs.append('pattern').attr('id', `${id}-st`).attr('width', 22).attr('height', 22).attr('patternUnits', 'userSpaceOnUse');
    stripes.append('rect').attr('width', 22).attr('height', 22).attr('fill', c.ground); stripes.append('rect').attr('width', 8).attr('height', 22).attr('fill', c.stripe);
    // tight satin trousers: two narrow legs
    const leg = side => body.append('path').attr('d', curve([[X + side * 4, Y.crotch - 6], [X + side * S.hi, Y.hi], [X + side * (S.hi - 14), Y.crotch + 30], [X + side * 84, Y.knee], [X + side * 54, Y.ankle]]) + `L${X + side * 12} ${Y.ankle}` + curve([[X + side * 12, Y.ankle], [X + side * 14, Y.knee], [X + side * 6, Y.crotch + 4]]).replace(/^M/, 'L') + 'Z').attr('fill', sheen('tr', c.satinShade, c.satin, '#EEF7F2'));
    leg(-1); leg(1);
    body.append('path').attr('d', `M${X - S.hi} ${Y.hi - 30}L${X - S.hi + 4} ${Y.crotch + 20}L${X} ${Y.crotch + 2}L${X + S.hi - 4} ${Y.crotch + 20}L${X + S.hi} ${Y.hi - 30}Z`).attr('fill', sheen('hp', c.satinShade, c.satin, '#EEF7F2'));
    [-1, 1].forEach(side => body.append('path').attr('d', `M${X + side * 33 - 26} ${Y.ankle}h52l4 ${Y.foot - Y.ankle}h-60z`).attr('fill', c.shoe));
    // shirt, tucked: shoulders to the waistband, close over the middle
    shape([L(S.sh - 26, Y.sh - 4), L(S.sh, Y.sh + 20), L(S.bu, Y.bu), L(S.wa, Y.wa), L(S.hi - 2, Y.hi - 30)], `url(#${id}-st)`);
    body.append('rect').attr('x', X - S.hi).attr('y', Y.hi - 34).attr('width', 2 * S.hi).attr('height', 40).attr('fill', sheen('wb', c.satinShade, c.satin, '#EEF7F2'));
    // the belt across the fullest part
    body.append('rect').attr('x', X - S.wa - 4).attr('y', Y.wa - 12).attr('width', 2 * S.wa + 8).attr('height', 24).attr('fill', c.belt);
    body.append('rect').attr('x', X - 16).attr('y', Y.wa - 17).attr('width', 32).attr('height', 34).attr('fill', 'none').attr('stroke', p.accent).attr('stroke-width', 5);
    // sleeves (long, striped)
    [-1, 1].forEach(side => body.append('path').attr('d', armPath(side)).attr('fill', 'none').attr('stroke', `url(#${id}-st)`).attr('stroke-width', 40).attr('stroke-linecap', 'round'));
    [-1, 1].forEach(side => body.append('circle').attr('cx', X + side * (S.hi + 18)).attr('cy', Y.hi + 62).attr('r', 15).attr('fill', p.skin));
    // buttoned to the neck
    body.append('rect').attr('x', X - 20).attr('y', Y.chin - 4).attr('width', 40).attr('height', Y.sh - Y.chin + 2).attr('fill', p.skin);
    body.append('path').attr('d', `M${X - 34} ${Y.sh - 8}L${X} ${Y.sh + 16}L${X + 34} ${Y.sh - 8}`).attr('fill', c.ground).attr('stroke', c.stripe).attr('stroke-width', 4);
  } else {
    const c = p.her, satin = sheen('s', c.shade, c.satin, c.light), deep = sheen('d', c.shade, c.satin, c.satin);
    // long robe coat behind the shirt: back panel to below the knee
    shape([L(S.sh + 6, Y.sh + 6), L(S.bu + 26, Y.bu + 20), L(S.wa + 34, Y.wa + 40), L(S.hi + 44, Y.hi + 80), L(S.hi + 56, Y.knee + 70)], deep);
    // fluid wide-leg trousers
    const leg = side => body.append('path').attr('d', curve([[X + side * 4, Y.crotch - 6], [X + side * S.hi, Y.hi], [X + side * (S.hi + 14), Y.crotch + 40], [X + side * 138, Y.knee + 40], [X + side * 150, Y.ankle + 6]]) + `L${X + side * 10} ${Y.ankle + 6}L${X + side * 6} ${Y.crotch + 4}Z`).attr('fill', satin);
    leg(-1); leg(1);
    [-1, 1].forEach(side => body.append('path').attr('d', `M${X + side * 70 - 26} ${Y.ankle + 6}h52l2 ${Y.foot - Y.ankle}h-56z`).attr('fill', c.shoe));
    // the shirt, loose: skims past the hips, open at the neck
    shape([L(S.sh - 20, Y.sh - 4), L(S.sh, Y.sh + 20), L(S.bu + 4, Y.bu), L(S.wa + 8, Y.wa), L(S.hi + 18, Y.crotch + 10)], satin);
    body.append('rect').attr('x', X - 20).attr('y', Y.chin - 4).attr('width', 40).attr('height', Y.sh - Y.chin + 6).attr('fill', p.skin);
    body.append('path').attr('d', `M${X - 36} ${Y.sh - 10}L${X} ${Y.sh + 96}L${X + 36} ${Y.sh - 10}Z`).attr('fill', p.skin);
    // satin collar catching the light, up by the face
    [-1, 1].forEach(side => body.append('path').attr('d', `M${X + side * 36} ${Y.sh - 12}L${X + side * 4} ${Y.sh + 96}L${X + side * 30} ${Y.sh + 70}L${X + side * 70} ${Y.sh - 2}Z`).attr('fill', c.light));
    // the coat's open front panels and its shawl edge
    [-1, 1].forEach(side => {
      body.append('path').attr('d', curve([[X + side * (S.sh - 8), Y.sh + 2], [X + side * (S.bu + 22), Y.bu + 30], [X + side * (S.wa + 32), Y.wa + 60], [X + side * (S.hi + 52), Y.knee + 70]]) + `L${X + side * (S.hi + 2)} ${Y.knee + 70}` + curve([[X + side * (S.hi + 2), Y.knee + 70], [X + side * (S.wa - 10), Y.wa + 60], [X + side * (S.bu - 30), Y.bu + 10], [X + side * 74, Y.sh + 2]]).replace(/^M/, 'L') + 'Z').attr('fill', deep);
      body.append('path').attr('d', curve([[X + side * 74, Y.sh + 2], [X + side * (S.bu - 30), Y.bu + 10], [X + side * (S.wa - 10), Y.wa + 60]])).attr('fill', 'none').attr('stroke', c.light).attr('stroke-width', 9).attr('stroke-linecap', 'round');
      // loose tie belt hanging at the side
      body.append('path').attr('d', `M${X + side * (S.wa + 30)} ${Y.wa + 30}q${side * 10} 70 ${side * -6} 150`).attr('fill', 'none').attr('stroke', c.satin).attr('stroke-width', 12).attr('stroke-linecap', 'round');
    });
    // wide coat sleeves
    [-1, 1].forEach(side => body.append('path').attr('d', armPath(side)).attr('fill', 'none').attr('stroke', deep).attr('stroke-width', 56).attr('stroke-linecap', 'round'));
    [-1, 1].forEach(side => body.append('circle').attr('cx', X + side * (S.hi + 18)).attr('cy', Y.hi + 68).attr('r', 15).attr('fill', p.skin));
  }
  // head, face fringe and gold hoops on top
  body.append('ellipse').attr('cx', X).attr('cy', Y.head).attr('rx', 46).attr('ry', 56).attr('fill', p.skin);
  body.append('path').attr('d', `M${X - 52} ${Y.head + 10}Q${X - 50} ${Y.head - 70} ${X} ${Y.head - 68}Q${X + 50} ${Y.head - 70} ${X + 52} ${Y.head + 10}Q${X + 40} ${Y.head - 40} ${X + 3} ${Y.head - 46}Q${X - 40} ${Y.head - 40} ${X - 52} ${Y.head + 10}Z`).attr('fill', p.hair);
  [-1, 1].forEach(side => body.append('circle').attr('cx', X + side * 47).attr('cy', Y.head + 22).attr('r', 9).attr('fill', 'none').attr('stroke', p.accent).attr('stroke-width', 4));

  // tag, title
  const head = svg.append('g'), tag = String(p.tag), tagW = 44 + tag.length * 22;
  const pill = head.append('g');
  pill.append('rect').attr('x', X - tagW / 2).attr('y', p.top).attr('width', tagW).attr('height', 56).attr('rx', 28).attr('fill', p.tagDark ? p.ink : p.accent);
  label(pill, X, p.top + 37, tag, {size: 23, anchor: 'middle', color: p.paper});
  const big = p.titleStyle === 'big' && p.title ? txt(head, p.titleX ?? 70, p.titleY ?? p.top + 230, String(p.title).toUpperCase(), {size: p.titleSize ?? 150, role: 'text', weight: 500, leading: .9, spacing: -.01, anchor: p.titleAnchor ?? 'start', color: p.accent}) : null;
  const title = p.title && !big ? glyphs(head, String(p.title).toUpperCase(), X, p.top + 150, 70, {by: 'word', anchor: 'middle', color: p.ink, role: 'wide'}) : [];

  // notes: a ring on the detail, a fine line out to the side, the label above the line
  const notes = p.notes.map(n => {
    const g = svg.append('g'), side = n.side ?? (n.px < X ? 'left' : 'right'), ly = n.ly ?? n.py, ex = side === 'left' ? 70 : W - 70, bx = side === 'left' ? 300 : W - 300;
    const ring = g.append('circle').attr('cx', n.px).attr('cy', n.py).attr('r', 16).attr('fill', 'none').attr('stroke', p.accent).attr('stroke-width', 4);
    const line = g.append('path').attr('d', `M${n.px + (side === 'left' ? -16 : 16)} ${n.py}L${bx} ${ly}L${ex} ${ly}`).attr('fill', 'none').attr('stroke', p.accent).attr('stroke-width', 2.5);
    if (p.noteStyle === 'box') {
      ring.attr('stroke', p.ink).attr('stroke-width', 3); line.attr('stroke', p.ink).attr('stroke-width', 2);
      const size = 38, rows = String(n.text).toLowerCase().split('\n'), pitch = size * 1.28, y0 = ly - 14 - (rows.length - 1) * pitch, tg = g.append('g');
      const items = rows.map((r, i) => { const tx = txt(tg, 0, y0 + i * pitch, r, {size, role: 'text', weight: 500, color: p.ink}); const w = (tx.node().getComputedTextLength?.() || r.length * 21) + 22;
        const x0 = side === 'left' ? ex - 10 : ex - w + 10; tx.attr('x', x0 + 11).selectAll('tspan').attr('x', x0 + 11);
        const rect = tg.insert('rect', 'text').attr('x', x0).attr('y', y0 + i * pitch - size * .92).attr('height', size * 1.22).attr('fill', '#FFFFFF').attr('stroke', 'rgba(17,17,17,.12)');
        return {rect, w, x0, tx}; });
      return {n, ring, line, text: tg, items};
    }
    const rows = String(n.text).toUpperCase().split('\n'), text = txt(g, ex, ly - 16 - (rows.length - 1) * 27 * 1.3, rows.join('\n'), {size: 27, role: 'bold', leading: 1.3, anchor: side === 'left' ? 'start' : 'end', color: p.ink});
    return {n, ring, line, text};
  });

  return {
    seek(t) {
      const out = leave(t, p.life, .3), rise = glide(span(t, 0, .6));
      fig.attr('opacity', clamp(rise * 1.6) * (1 - out)).attr('transform', `translate(${X} ${Y.foot}) scale(${(.97 + .03 * rise) * drift(t, .015, 7)}) translate(${-X} ${-Y.foot})`);
      pill.attr('opacity', p.tag ? fade(t, .05, .3) * (1 - out) : 0);
      title.forEach((u, i) => { const q = span(t, p.titleAt + i * .14, .35); pose(u, {y: (1 - glide(q)) * 18, o: easeInOut(q) * (1 - out), blur: (1 - glide(q)) * 7}); });
      big?.attr('opacity', easeInOut(span(t, p.titleAt, .35)) * (1 - out)).style('filter', t < p.titleAt + .35 ? `blur(${((1 - glide(span(t, p.titleAt, .35))) * 12).toFixed(1)}px)` : null);
      notes.forEach(({n, items}) => items?.forEach(({rect, w}, i) => rect.attr('width', w * glide(span(t, n.at + .3 + i * .15, .35)))));
      notes.forEach(({n, ring, line, text}) => {
        const q = glide(span(t, n.at, .35)), len = line.node().__len ??= line.node().getTotalLength();
        ring.attr('opacity', clamp(q * 2) * (1 - out)).attr('r', 16 + 10 * (1 - q));
        line.attr('stroke-dasharray', `${len} ${len}`).attr('stroke-dashoffset', len * (1 - glide(span(t, n.at + .1, .4)))).attr('opacity', 1 - out);
        text.attr('opacity', fade(t, n.at + .3, .3) * (1 - out));
      });
    },
  };
}
