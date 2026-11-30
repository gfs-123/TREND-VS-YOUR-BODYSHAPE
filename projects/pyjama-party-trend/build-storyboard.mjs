// Writes storyboard.json for pyjama-party-trend. Edit this file, not the JSON: `node projects/pyjama-party-trend/build-storyboard.mjs`.
// Brief (2026-11-29), Day 1 of "Trend vs Your Body Shape": a 9:16 talkback background (the user talks over it; no
// narration, captions or sound effects) in 3 beats: (1) the trend source, pyjama dressing for parties (ELLE, 19 Nov),
// with the user's three runway photos; (2) a kind illustrated apple-shape figure in the runway version (tight satin
// trousers, shirt tucked in and belted); (3) the same figure her way (one colour, fluid wide leg, shirt untucked and
// open at the neck, shine near the face, long robe coat). Palette: cream #F6F1E7, gold #B99042, black #111111, no
// yellow. Labels "TREND" and "HER STYLE". Hook "Pyjamas are partywear now. But not like this." Close "Comfort is the
// new glamour." End card "Refind Her. Restyle her." Never say "weight loss", "hide" or "slim".
// Style (2026-11-29, from the user's reference reel, screenshots; see reference.md): stacked heavy lowercase hook over a
// full-bleed photo; big thin hyphenated capitals off-centre (the reel's pale yellow becomes the brand gold: the brief
// says no yellow); lowercase captions on white highlight boxes; a thin double-headed X of arrows over a photo; a
// blurred-photo moment; a handwritten journal page with stuck-on photos to close. Mostly hard cuts.
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url)), A = 'projects/pyjama-party-trend/assets';
const PAL = {paper: '#F6F1E7', ink: '#111111', accent: '#B99042'};
const X = 540;
const T = (name, seconds = .35) => ({name, seconds});
const shot = (id, duration, background, transition) => ({id, narration: '', duration, ...(transition ? {transition} : {}),
  camera: {push: .004}, candidates: [{background, status: 'usable'}]});
const photo = props => ({piece: 'overlays/editorial-photo', props: {accent: PAL.accent, ink: PAL.ink, ...props}});
const figure = props => ({piece: 'overlays/look-figure', props: {...PAL, noteStyle: 'box', titleStyle: 'big', titleSize: 124, titleY: 410, top: 240, ...props}});

const shots = [
  // 1. the trend source: three full-bleed runway photos
  shot('hook', 2.2, photo({src: `${A}/runway-2.jpg`, focus: [.5, .45], hookY: 780, hookSize: 140,
    hook: [{text: 'pyjamas', at: .1}, {text: 'are', at: .35}, {text: 'partywear', at: .6}, {text: 'now.', at: .9}]})),
  shot('satin', 1.8, photo({src: `${A}/runway-1.jpg`, focus: [.5, .35],
    words: [{text: 'Sa-\nTin', at: .05, x: 990, y: 860, anchor: 'end'}],
    boxes: [{lines: ['pyjama dressing', 'for parties'], at: .3, x: 110, y: 1240, size: 46}]})),
  shot('trend', 1.8, photo({src: `${A}/runway-3.jpg`, focus: [.5, .3], arrows: {at: .15, lines: [[260, 560, 840, 1380], [900, 520, 300, 1400]]},
    words: [{text: 'Trend', at: .05, x: 90, y: 900, size: 200}],
    boxes: [{lines: ['elle, 19 nov'], at: .35, x: 110, y: 1240, size: 46}]})),
  // 2. the runway version on an apple shape
  shot('runway', 6.5, figure({look: 'runway', tag: 'Trend', title: 'But not\nlike this.', titleAt: .2, notes: [
    {text: 'tight satin\ntrousers', at: 1.3, px: X - 66, py: 1250, side: 'left', ly: 1290},
    {text: 'shirt\ntucked in', at: 2.4, px: X - 96, py: 1005, side: 'left', ly: 1060},
    {text: 'belted at\nthe middle', at: 3.5, px: X + 90, py: 940, side: 'right', ly: 900}]})),
  // 3. the same figure, her way
  shot('her', 8, figure({look: 'her', tag: '', title: 'Her\nstyle.', titleAt: .15, notes: [
    {text: 'one colour', at: 1.0, px: X - 112, py: 1000, side: 'left', ly: 1040},
    {text: 'fluid\nwide leg', at: 2.2, px: X - 112, py: 1360, side: 'left', ly: 1330},
    {text: 'untucked,\nopen neck', at: 3.4, px: X - 8, py: 820, side: 'left', ly: 790},
    {text: 'shine near\nthe face', at: 4.6, px: X + 44, py: 772, side: 'right', ly: 680},
    {text: 'long robe\ncoat', at: 5.8, px: X + 172, py: 1090, side: 'right', ly: 1020}]})),
  // close: the blurred-photo moment
  shot('close', 3.5, photo({src: `${A}/runway-3.jpg`, blur: 26, dim: .2, push: .03,
    words: [{text: 'Com-\nfort', at: .1, x: 90, y: 800, size: 210}, {text: 'Glam-\nour.', at: 1.6, x: 90, y: 800, size: 210}],
    boxes: [{lines: ['comfort is the', 'new glamour.'], at: .5, x: 110, y: 1240, size: 50}]}), T('blur_dissolve', .4)),
  // end card: the journal page
  shot('end', 4, {piece: 'overlays/notebook-card', props: {surround: PAL.ink, ink: PAL.ink, accent: PAL.accent, paper: '#FBF8F1',
    photos: [{src: `${A}/runway-1.jpg`, x: 330, y: 470, w: 200, r: -8, at: 0}, {src: `${A}/runway-2.jpg`, x: 560, y: 440, w: 200, r: 4, at: .1}, {src: `${A}/runway-3.jpg`, x: 790, y: 480, w: 200, r: 9, at: .2}],
    lines: [{text: 'Refind Her.', at: .4, x: 170, y: 900}, {text: 'Restyle her.', at: 1.4, x: 250, y: 1130}], ruleAt: 2.4}}, T('soft_zoom', .3)),
];

const storyboard = {
  title: 'Trend vs your body shape, day 1: pyjamas are partywear',
  theme: 'fashion',
  format: {width: 1080, height: 1920, fps: 30},
  lead: 0,
  autoSounds: false,
  sections: [
    {id: 'source', title: 'The trend: pyjamas are partywear (ELLE, 19 Nov)', shots: ['hook', 'satin', 'trend'], job: 'hook'},
    {id: 'runway', title: 'Runway version on an apple shape: but not like this', shots: ['runway'], job: 'contrast'},
    {id: 'her', title: 'Her style: one colour, wide leg, robe coat', shots: ['her'], job: 'payoff'},
    {id: 'close', title: 'Comfort is the new glamour + journal end card', shots: ['close', 'end'], job: 'ask'},
  ],
  shots,
};
writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 1) + '\n');
console.log(`storyboard.json: ${shots.length} shots, ${shots.reduce((s, x) => s + x.duration, 0).toFixed(1)} s`);
