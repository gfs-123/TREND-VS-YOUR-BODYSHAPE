// Builds one "talkback PiP" episode as a HyperFrames project (9:16, 1080x1920).
//   node projects/talkback-pip/build.mjs projects/talkback-pip/episodes/<episode>.json
// Writes projects/talkback-pip/out/<id>/ (index.html, compositions/, assets/). Edit the episode JSON, not the output.
//
// The format (see style/references/stylist-talkback-pip/reference.md): she talks in a small window at the lower left
// while a full-screen picture changes on every phrase she says, about every 3 s; small white lowercase captions;
// one big statement word now and then; a cover grid with the hook; an end card with the call to action.
//
// Each beat in the JSON is one phrase of the script and one picture:
//   "src":  an image we own (path from the repo root), shown full-screen
//   "ref":  a reference photo we do NOT own (file in the episode's assets folder), shown small on cream with "credit"
//   "need": a picture still to make or shoot; shows a labelled cream slot so the timing can be checked
//   "word": optional statement word over the picture; "cover": true puts the beat on the cover grid
// Timing comes from talk.transcript (word list from `npx hyperframes transcribe`), matched to the script by position;
// without one it is estimated from the word count, so a draft can be checked before the video exists.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync} from 'node:fs';
import {join, basename, dirname, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const epFile = process.argv[2];
if (!epFile) throw Error('usage: node projects/talkback-pip/build.mjs <episode.json>');
const ep = JSON.parse(readFileSync(resolve(REPO, epFile), 'utf8'));
// Two layouts: "pip" (her in a small lower-left window, pictures full-screen) and "cards" (her full-screen in her room,
// pictures float over her as cards, one big word at a time). `--layout cards` overrides the episode's "layout".
const li = process.argv.indexOf('--layout');
const LAYOUT = li > 0 ? process.argv[li + 1] : ep.layout || 'pip';
if (!['pip', 'cards'].includes(LAYOUT)) throw Error(`unknown layout ${LAYOUT}`);
const CARDS = LAYOUT === 'cards';
const OUT = join(REPO, 'projects/talkback-pip/out', ep.id + (CARDS ? '-cards' : ''));
rmSync(join(OUT, 'compositions'), {recursive: true, force: true});
mkdirSync(join(OUT, 'compositions'), {recursive: true});
mkdirSync(join(OUT, 'assets'), {recursive: true});

const W = 1080, H = 1920;
const C = {cream: '#F6F1E7', gold: '#B99042', ink: '#111111'};
const PIP = {x: 64, y: 760, w: 330, h: 586};          // her window: lower left, inside the 9:16 safe band
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r3 = n => +n.toFixed(3);

// ---- assets: copy each used file into the project once
const copied = new Map();
function asset(path) {
  if (copied.has(path)) return copied.get(path);
  const name = `${copied.size.toString().padStart(2, '0')}-${basename(path)}`;
  copyFileSync(resolve(REPO, path), join(OUT, 'assets', name));
  copied.set(path, `assets/${name}`);
  return `assets/${name}`;
}
const refPath = f => join(ep.assets, f);

// ---- word timing
const words = [];   // {text, beat, start, end}
ep.beats.forEach((b, bi) => b.line.split(/\s+/).filter(Boolean).forEach(text => words.push({text, beat: bi})));
let talkLen = null;
if (ep.talk?.src) {
  talkLen = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', resolve(REPO, ep.talk.src)]).toString();
}
if (ep.talk?.transcript) {
  const t = JSON.parse(readFileSync(resolve(REPO, ep.talk.transcript), 'utf8'));
  const list = (Array.isArray(t) ? t : t.words).filter(w => /[\p{L}\p{N}]/u.test(w.text));
  if (list.length !== words.length) console.warn(`transcript has ${list.length} words, script ${words.length}: edit the beat lines to match what she said`);
  words.forEach((w, i) => { const s = list[Math.min(i, list.length - 1)]; w.start = s.start; w.end = s.end; });
} else {
  let t = 0.3;                                          // estimate: ~2.7 words a second, a pause after each sentence
  for (const w of words) { w.start = r3(t); t += 0.37; w.end = r3(t - 0.04); if (/[.!?:]$/.test(w.text)) t += 0.3; }
}
const beats = ep.beats.map((b, bi) => {
  const ws = words.filter(w => w.beat === bi);
  return {...b, i: bi, start: ws[0].start, last: ws.at(-1).end};
});
beats.forEach((b, i) => { b.start = i === 0 ? 0 : r3(b.start - 0.08); });
beats.forEach((b, i) => { b.end = i < beats.length - 1 ? beats[i + 1].start : null; });
const speechEnd = words.at(-1).end;
const DUR = r3(talkLen ? Math.min(talkLen, speechEnd + ep.end.hold) : speechEnd + ep.end.hold);
beats.at(-1).end = DUR;
const coverEnd = beats.filter(b => b.cover).at(-1)?.end ?? 0;
const endStart = beats.find(b => b.ch === 'end')?.start ?? DUR;

// ---- one picture (full-screen photo, credited reference card, or a slot still to fill)
function picture(b, id, start, dur) {
  const t = `data-start="${r3(start)}" data-duration="${r3(dur)}"`;
  if (b.src) return `<div id="${id}" ${t} class="clip pic"><div class="push"><img src="${asset(b.src)}" alt=""></div></div>`;
  if (b.ref) return `<div id="${id}" ${t} class="clip pic ref"><div class="push"><img src="${asset(refPath(b.ref))}" alt=""><p class="credit">${esc(b.credit || 'Reference')}</p></div></div>`;
  return `<div id="${id}" ${t} class="clip pic need"><div class="push"><p class="tag">picture needed</p><p class="desc">${esc(b.need || '')}</p></div></div>`;
}
const pictureCss = `
  .pic { position: absolute; inset: 0; overflow: hidden; background: ${C.ink}; }
  .pic .push { position: absolute; inset: 0; }
  .pic img { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
  .pic.ref, .pic.need { background: ${C.cream}; }
  .pic.ref img { left: 250px; top: 340px; width: 580px; height: 760px; box-shadow: 0 18px 50px rgba(17,17,17,.18); }
  .pic.ref .credit { position: absolute; left: 264px; top: 354px; margin: 0; padding: 6px 12px; background: rgba(17,17,17,.6);
                     font: 500 28px Montserrat; color: #fff; letter-spacing: .02em; }
  .pic.need .push { border: 3px solid ${C.gold}; inset: 320px 192px 780px 120px; }
  .pic.need .tag { margin: 70px 0 0; text-align: center; font: 600 28px Montserrat; letter-spacing: .25em; text-transform: uppercase; color: ${C.ink}; opacity: .75; }
  .pic.need .desc { margin: 36px 48px 0; text-align: center; font: 500 46px/1.25 Montserrat; color: ${C.ink}; }
  .word { position: absolute; left: 120px; width: 768px; top: 470px; margin: 0; text-align: center; font: 600 128px/1.05 Montserrat;
          color: #fff; text-shadow: 0 6px 30px rgba(0,0,0,.45); text-transform: lowercase; }
  .ref .word { top: 560px; font-size: 96px; }
  .need .word { color: ${C.ink}; text-shadow: none; top: 600px; left: 150px; width: 708px; font-size: 64px; font-weight: 700; }` + (CARDS ? `
  .pic, .pic.ref, .pic.need { background: transparent; overflow: visible; }
  .pic img, .pic.ref img { left: 170px; top: 300px; width: 740px; height: 920px; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  .pic.ref .credit { left: 184px; top: 314px; }
  .pic.need .push { background: ${C.cream}; inset: 300px 170px 700px 170px; box-shadow: 0 24px 60px rgba(0,0,0,.45); }` : '');

function scene(id, body, script, css = '') {
  return `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }${pictureCss}${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${script}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}

// ---- chapter scenes: every picture is a hard cut; it lands slightly large and settles (0.5 s), like a cut on a move
const hosts = [];
for (const ch of ['a', 'b', 'c', 'd']) {
  const bs = beats.filter(b => b.ch === ch && !b.cover);
  if (!bs.length) continue;
  const s0 = bs[0].start, s1 = bs.at(-1).end, id = `ch-${ch}`;
  let body = '', js = '';
  for (const b of bs) {
    const pid = `${id}-p${b.i}`, st = b.start - s0, d = b.end - b.start;
    let pic = picture(b, pid, st, d);
    if (b.word && !CARDS) pic = pic.replace(/<\/div><\/div>$/, `</div><p id="${pid}-w" class="word">${esc(b.word)}</p></div>`);
    body += `    ${pic}\n`;
    js += `    tl.fromTo("#${pid} .push", {scale: 1.06}, {scale: 1, duration: 0.5, ease: "expo.out"}, ${r3(st)});\n`;
    if (b.word && !CARDS) js += `    tl.fromTo("#${pid}-w", {opacity: 0, filter: "blur(8px)"}, {opacity: 1, filter: "blur(0px)", duration: 0.18, ease: "power4.out"}, ${r3(st + 0.15)});\n`;
  }
  writeFileSync(join(OUT, 'compositions', `${id}.html`), scene(id, body, js));
  hosts.push({id, start: s0, dur: s1 - s0, track: 1});
}

// ---- cover: six tiles, her live in one, the hook across the seam
{
  const id = 'cover', d = coverEnd;
  const tiles = ep.cover.tiles.map((tile, k) => {
    const x = (k % 3) * 360, y = Math.floor(k / 3) * 960, style = `left:${x}px;top:${y}px`;
    if (tile.talk) return ep.talk?.src
      ? `    <div class="tile" style="${style}"><video id="cover-talk" class="clip" data-start="0" data-duration="${r3(d)}" muted playsinline src="${asset(ep.talk.src)}"></video></div>`
      : `    <div class="tile need" style="${style}"><p>your video</p></div>`;
    if (tile.src) return `    <div class="tile" style="${style}"><img src="${asset(tile.src)}" alt=""></div>`;
    return `    <div class="tile need" style="${style}"><p>${esc(tile.need)}</p></div>`;
  }).join('\n');
  const body = `${tiles}
    <div id="cover-scrim"></div>
    <h1 id="cover-title" data-hold class="clip" data-start="0" data-duration="${r3(d)}">${esc(ep.cover.title)}</h1>
    <p id="cover-sub" class="clip" data-start="0" data-duration="${r3(d)}">${esc(ep.cover.sub)}</p>`;
  const css = `
    .tile { position: absolute; width: 360px; height: 960px; overflow: hidden; background: ${C.ink}; }
    .tile img { width: 360px; height: 960px; object-fit: cover; }
    .tile video { position: absolute; left: -90px; top: 0; width: 540px; height: 960px; object-fit: cover; }
    .tile.need { background: ${C.cream}; outline: 2px solid ${C.gold}; outline-offset: -14px; }
    .tile.need p { margin: 380px 40px 0; text-align: center; font: 500 30px/1.3 Montserrat; color: ${C.ink}; }
    #cover-scrim { position: absolute; left: 0; top: 640px; width: ${W}px; height: 640px;
                   background: linear-gradient(rgba(17,17,17,0), rgba(17,17,17,.38) 50%, rgba(17,17,17,0)); }
    #cover-title { position: absolute; left: 0; top: 820px; width: ${W}px; margin: 0; text-align: center;
                   font: 700 84px/1.05 Montserrat; color: #fff; text-shadow: 0 4px 24px rgba(0,0,0,.5); }
    #cover-sub { position: absolute; left: 0; top: 1020px; width: ${W}px; margin: 0; text-align: center;
                 font: 500 36px Montserrat; color: #fff; text-shadow: 0 2px 14px rgba(0,0,0,.6); }`;
  // frame 0 is the thumbnail: the title is already there; only the sub line arrives
  const js = `    tl.fromTo("#cover-sub", {opacity: 0}, {opacity: 1, duration: 0.2, ease: "power2.out"}, 0.5);\n`;
  writeFileSync(join(OUT, 'compositions', `${id}.html`), scene(id, body, js, css));
  hosts.push({id, start: 0, dur: d, track: 1});
}

// ---- end card over the last picture
{
  const id = 'endcard', d = DUR - endStart, e = ep.end;
  const body = `    <h2 id="end-title" class="clip" data-start="0" data-duration="${r3(d)}">${esc(e.title)}</h2>
    <p id="end-sub" class="clip" data-start="0" data-duration="${r3(d)}">${esc(e.sub)}</p>
    <p id="end-cta" class="clip" data-start="0" data-duration="${r3(d)}">${esc(e.cta)}</p>
    <p id="end-handle" class="clip" data-start="0" data-duration="${r3(d)}">${esc(e.handle)}</p>`;
  const css = `
    #root { background: ${C.ink}; }
    #end-title { position: absolute; left: 160px; top: 500px; width: 760px; margin: 0; text-align: center; font: 600 84px/1.12 Montserrat; color: ${C.cream}; }
    #end-sub { position: absolute; left: 0; top: 790px; width: ${W}px; margin: 0; text-align: center; font: 500 38px Montserrat; color: ${C.gold}; letter-spacing: .04em; }
    #end-cta { position: absolute; left: 0; top: 960px; width: ${W}px; margin: 0; text-align: center; font: 500 46px Montserrat; color: #fff; text-transform: lowercase; }
    #end-handle { position: absolute; left: 0; top: 1060px; width: ${W}px; margin: 0; text-align: center; font: 600 32px Montserrat; color: ${C.cream}; letter-spacing: .12em; }`;
  const js = ['end-title', 'end-sub', 'end-cta', 'end-handle'].map((n, k) =>
    `    tl.fromTo("#${n}", {opacity: 0, filter: "blur(8px)"}, {opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out"}, ${r3(0.1 + k * 0.35)});`).join('\n') + '\n';
  writeFileSync(join(OUT, 'compositions', `${id}.html`), scene(id, body, js, css));
  hosts.push({id, start: endStart, dur: d, track: 1});
}

// ---- captions: 4-word groups, broken at sentence ends; dark text over the cream cards
{
  const id = 'captions', groups = [];
  let g = [];
  words.forEach((w, i) => {
    g.push(w);
    const next = words[i + 1];
    if (!next || g.length === (CARDS ? 1 : 4) || /[.!?:,]$/.test(w.text) || next.beat !== w.beat) { groups.push(g); g = []; }
  });
  const onCream = t => { const b = beats.find(x => t >= x.start && t < x.end); return b && !b.cover && b.ch !== 'end' && !b.src; };
  const usable = groups.filter(gr => !beats[gr[0].beat].cover && beats[gr[0].beat].ch !== 'end');
  const body = usable.map((gr, k) => {
    const at = x => Math.max(0.15, x[0].start - 0.05);
    const s = at(gr), e = usable[k + 1] ? at(usable[k + 1]) - 0.02 : gr.at(-1).end + 0.4;
    const text = gr.map(w => w.text).join(' ').replace(/[.,:]$/, '').toLowerCase();
    if (CARDS) return `    <div id="cap${k}" class="clip cap" data-start="${r3(s)}" data-duration="${r3(e - s)}"><span${gr[0].text.length > 8 ? ' style="font-size:80px"' : ''}>${esc(gr[0].text.replace(/[.,:!?]$/, ''))}</span></div>`;
    return `    <div id="cap${k}" class="clip cap${onCream(gr[0].start) ? ' dark' : ''}" data-start="${r3(s)}" data-duration="${r3(e - s)}"><span>${esc(text)}</span></div>`;
  }).join('\n');
  const css = `
    .cap { position: absolute; left: 120px; width: 660px; top: 1150px; text-align: center; overflow: visible; }
    .cap span { display: inline-block; padding: 4px 16px 6px; background: rgba(17,17,17,.5); font: 600 46px/1.15 Montserrat; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,.35); }
    .cap.dark span { background: none; color: ${C.ink}; text-shadow: none; }` + (CARDS ? `
    .cap { left: 120px; width: 768px; top: 1100px; }
    .cap span { background: none; padding: 0; font: italic 700 104px/1.1 Montserrat; color: ${C.cream};
                -webkit-text-stroke: 2px ${C.ink}; paint-order: stroke fill; text-shadow: 0 4px 24px rgba(0,0,0,.55); }` : '');
  writeFileSync(join(OUT, 'compositions', `${id}.html`), scene(id, body, '', css));
  hosts.push({id, start: 0, dur: endStart, track: 3, kind: 'captions'});
}

// ---- root: scene hosts, and her window (one video with sound; a labelled slot until the video exists)
const talk = ep.talk?.src
  ? `<video id="talk" class="clip" data-start="0" data-duration="${DUR}" data-track-index="2" data-has-audio="true" playsinline src="${asset(ep.talk.src)}"></video>`
  : `<p class="pip-need">${CARDS ? 'your video, full screen' : 'your video'}</p>`;
const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
  <style>
    body { margin: 0; background: ${C.ink}; }
    #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.ink}; }
    #pip { position: absolute; left: ${PIP.x}px; top: ${PIP.y}px; width: ${PIP.w}px; height: ${PIP.h}px; overflow: hidden;
           border: 4px solid ${C.cream}; box-shadow: 0 12px 40px rgba(0,0,0,.35); background: ${C.cream}; z-index: 5; opacity: 0; }
    #pip video { position: absolute; left: 0; top: 0; width: ${PIP.w}px; height: ${PIP.h}px; object-fit: cover; }
    ${CARDS ? `#pip { left: 0; top: 0; width: ${W}px; height: ${H}px; border: 0; box-shadow: none; z-index: 0; background: #6d6253; }
    #pip video { width: ${W}px; height: ${H}px; }
    .pip-need { margin-top: 1500px !important; color: ${C.cream} !important; }` : ''}
    .pip-need { margin: 250px 0 0; text-align: center; font: 600 28px Montserrat; letter-spacing: .2em; text-transform: uppercase; color: ${C.ink}; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="${W}" data-height="${H}">
${hosts.map(h => `    <div id="${h.id}" data-composition-id="${h.id}" data-composition-src="compositions/${h.id}.html" data-start="${r3(h.start)}" data-duration="${r3(h.dur)}" data-track-index="${h.track}" data-track-kind="${h.kind || 'graphics'}" data-width="${W}" data-height="${H}" style="z-index:${h.kind ? 6 : h.id === 'endcard' ? 7 : 1}"></div>`).join('\n')}
    <div id="pip">${talk}</div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.set("#pip", {opacity: 1}, ${r3(coverEnd)});
    tl.to("#pip", {opacity: 0, duration: 0.25, ease: "power2.in"}, ${r3(endStart)});
    window.__timelines["main"] = tl;
  </script>
</body>
</html>
`;
writeFileSync(join(OUT, 'index.html'), html);
copyFileSync(join(REPO, 'projects/talkback-pip/hyperframes.template.json'), join(OUT, 'hyperframes.json'));
console.log(`${ep.id}: ${DUR}s, ${beats.length} beats (${beats.filter(b => b.need).length} pictures still needed), cover ${r3(coverEnd)}s, end card at ${r3(endStart)}s${ep.talk?.transcript ? '' : ' [timing estimated]'}`);
