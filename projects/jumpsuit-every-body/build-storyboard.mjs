// Writes storyboard.json for jumpsuit-every-body. Edit this file, not the JSON: `node projects/jumpsuit-every-body/build-storyboard.mjs`.
// Brief (2026-11-28): "make a video about how to recreate this look for all body shapes so it looks hot on all 5 body
// shapes on a woman over 50", with the user's clip (5 s, no sound: a woman over 50 walking through a glass-roofed
// arcade in an olive sleeveless jumpsuit, black slouchy bag, gold hoops, olive mules) and a still of the same look.
// Narrated with the free local voice; theme fashion (the footage carries it: card over its own blur, one white word,
// pointer notes); the five shapes are drawn with overlays/body-shape. Every beat lands on a spoken word: w(shot, word).
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url)), A = 'projects/jumpsuit-every-body/assets';
const voiceFile = join(dir, 'voice/voice.json');
const voice = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : null;
const bare = s => s.replace(/[^\p{L}\p{N}'+-]/gu, '').toLowerCase();
const lines = {};
function w(shot, word, {nth = 1, dt = 0} = {}) {
  const spoken = voice?.shots?.[shot];
  const list = spoken && spoken.text === lines[shot] ? spoken.words : lines[shot].split(/\s+/).map((text, i) => ({text, start: i * .32}));
  let seen = 0;
  for (const tok of list) if (bare(tok.text) === bare(word) && ++seen === nth) return +(tok.start + dt).toFixed(3);
  throw Error(`${shot}: no word "${word}" (#${nth}) in "${lines[shot]}"`);
}

const shots = [];
const KICK = {3: .6, 2: .4, 1: .25};
const T = (name, seconds = .3) => ({name, seconds});
function shot(id, narration, {emphasis = {}, transition, tone, hold = .25, sounds = () => []}, make) {
  lines[id] = narration;
  const spoken = voice?.shots?.[id], lastEnd = spoken?.words?.at(-1)?.end ?? 0;
  const duration = spoken?.text === narration ? +(Math.max(spoken.duration, lastEnd + .04) + hold).toFixed(3) : undefined;
  const kicks = Object.entries(emphasis).filter(([, l]) => l >= 2).map(([word, level]) => ({at: w(id, word), amp: KICK[level]}));
  shots.push({id, narration, ...(duration ? {duration} : {}), emphasis, ...(tone ? {tone} : {}), ...(shots.length && transition ? {transition} : {}),
    camera: {push: .008, kicks}, sounds: sounds(), candidates: make().map((c, i) => ({...c, status: i === 0 ? 'usable' : 'rejected'}))});
}
const clip = (props) => ({background: {piece: 'overlays/clip-reel', props: {frames: `${A}/clip/{n}.jpg`, count: 121, fps: 24, ...props}}});
const still = (props) => ({background: {piece: 'overlays/clip-reel', props: {still: `${A}/look.jpg`, card: {x: 110, y: 290, w: 860}, ...props}}});
const shape = (props) => ({background: {piece: 'overlays/body-shape', props: {of: 5, guideAt: .3, ...props}}});
const sfx = (name, at, gain = -16) => ({name, at: +at.toFixed(3), gain});

// ---- hook: the look itself, then the promise
shot('hook', 'This one look works on every body over fifty.', {emphasis: {every: 3, body: 2, fifty: 2},
  sounds: () => [sfx('impact', w('hook', 'every'), -15)]}, () => [
  clip({start: 0, speed: 1, words: [{text: 'One look', at: w('hook', 'one'), face: 'tall'}, {text: 'Every body', at: w('hook', 'every')}, {text: 'Over 50', at: w('hook', 'fifty'), face: 'tall'}]}),
  clip({layout: 'full', words: [{text: 'Every body', at: w('hook', 'every')}]}),
]);
shot('hook2', 'Here\'s how to make it hot on yours.', {emphasis: {hot: 3, yours: 2}, transition: T('whip_pan', .25)}, () => [
  clip({layout: 'full', start: 2.2, speed: .8, push: .06, words: [{text: 'Hot', at: w('hook2', 'hot')}, {text: 'On yours', at: w('hook2', 'yours'), face: 'tall'}]}),
]);
// ---- the formula: the still, each piece ringed as it is named
shot('formula', 'The formula: an olive jumpsuit, a slouchy black bag, gold hoops, and a low mule.', {emphasis: {formula: 2, olive: 1, bag: 1, hoops: 1, mule: 1},
  transition: T('soft_zoom', .3)}, () => [
  still({kicker: 'The formula', notes: [
    {text: 'Olive jumpsuit', sub: 'Stand collar, wide leg', at: w('formula', 'olive'), px: .53, py: .55, onCard: true, side: 'right', ly: 900},
    {text: 'Slouchy black bag', at: w('formula', 'slouchy'), px: .4, py: .43, onCard: true, side: 'left', ly: 700},
    {text: 'Gold hoops', at: w('formula', 'gold'), px: .56, py: .165, onCard: true, side: 'right', ly: 480},
    {text: 'Low mule', at: w('formula', 'mule'), px: .51, py: .93, onCard: true, side: 'left', ly: 1300}]}),
]);
// ---- the five shapes
shot('hourglass', 'Hourglass? Add a thin belt at your natural waist.', {emphasis: {hourglass: 3, belt: 2, waist: 2}, transition: T('punch_zoom', .2)}, () => [
  shape({shape: 'hourglass', name: 'Hourglass', index: 1, fix: 'belt', fixAt: w('hourglass', 'belt'),
    tips: [{text: 'Thin black belt', at: w('hourglass', 'thin')}, {text: 'At the natural waist', at: w('hourglass', 'natural')}]}),
]);
shot('pear', 'Pear? Add a cropped jacket to build your shoulders, and keep the leg wide.', {emphasis: {pear: 3, jacket: 2, wide: 2}, transition: T('whip_pan', .25)}, () => [
  shape({shape: 'pear', name: 'Pear', index: 2, fix: 'jacket', fixAt: w('pear', 'cropped'),
    tips: [{text: 'Cropped black jacket', at: w('pear', 'cropped')}, {text: 'Keep the wide leg', at: w('pear', 'keep')}]}),
]);
shot('apple', 'Apple? Skip the belt. Open the collar into a deep V, and let it skim, not cling.', {emphasis: {apple: 3, skip: 2, deep: 2, skim: 2}, transition: T('punch_zoom', .2)}, () => [
  shape({shape: 'apple', name: 'Apple', index: 3, fix: 'deep-v', fixAt: w('apple', 'deep'),
    tips: [{text: 'Skip the belt', at: w('apple', 'skip')}, {text: 'Open it to a deep V', at: w('apple', 'deep')}, {text: 'Skim, don\'t cling', at: w('apple', 'skim')}]}),
]);
shot('rectangle', 'Rectangle? Create curves with a wide belt, and roll the hem to the ankle.', {emphasis: {rectangle: 3, curves: 2, belt: 2}, transition: T('whip_pan', .25)}, () => [
  shape({shape: 'rectangle', name: 'Rectangle', index: 4, fix: 'wide-belt', fixAt: w('rectangle', 'wide'),
    tips: [{text: 'Wide belt for curves', at: w('rectangle', 'wide')}, {text: 'Hem at the ankle', at: w('rectangle', 'roll')}]}),
]);
shot('inverted', 'Inverted triangle? Soften your shoulders with a cap sleeve, and go fuller in the leg.', {emphasis: {inverted: 3, soften: 2, fuller: 2}, transition: T('punch_zoom', .2)}, () => [
  shape({shape: 'inverted', name: 'Inverted Triangle', index: 5, fix: 'cap-sleeve', fixAt: w('inverted', 'cap'),
    tips: [{text: 'Soft cap sleeve', at: w('inverted', 'cap')}, {text: 'Fuller wide leg', at: w('inverted', 'fuller')}]}),
]);
// ---- the over-fifty secret, back on the footage
shot('secret', 'And the over-fifty secret?', {emphasis: {secret: 3}, transition: T('colour_burst', .35), hold: .35,
  sounds: () => [sfx('riser', w('secret', 'secret', {dt: -1.2}), -18)]}, () => [
  clip({start: 3.4, speed: .7, words: [{text: 'The secret', at: w('secret', 'secret')}]}),
]);
shot('fit', 'Tailoring. Hem it to show your ankle, and keep the gold near your face.', {emphasis: {tailoring: 3, ankle: 2, face: 2}, transition: T('soft_zoom', .25),
  sounds: () => [sfx('impact', w('fit', 'tailoring'), -15)]}, () => [
  still({kicker: 'Tailoring', notes: [
    {text: 'Show the ankle', at: w('fit', 'ankle'), px: .51, py: .9, onCard: true, side: 'left', ly: 1260},
    {text: 'Gold near the face', at: w('fit', 'gold'), px: .56, py: .165, onCard: true, side: 'right', ly: 580}]}),
]);
// ---- the ask
shot('cta', 'Comment JUMPSUIT, and I\'ll send you the exact pieces.', {emphasis: {jumpsuit: 3, pieces: 2}, transition: T('whip_pan', .25), hold: .8,
  sounds: () => [sfx('ding', w('cta', 'jumpsuit', {dt: .2}), -17)]}, () => [
  clip({start: 1, speed: .9, words: [{text: 'Comment', at: w('cta', 'comment'), face: 'tall'}, {text: 'Jumpsuit', at: w('cta', 'jumpsuit')}]}),
]);

const storyboard = {
  title: 'One look, every body over 50',
  theme: 'fashion',
  format: {width: 1080, height: 1920, fps: 30},
  captions: 'ink-bar',
  lead: 0,
  autoSounds: true,
  voice: {provider: 'kokoro', voice: 'af_maple', speed: 1.05},
  sections: [
    {id: 'hook', title: 'The look, on every body', shots: ['hook', 'hook2'], job: 'hook'},
    {id: 'formula', title: 'The formula, piece by piece', shots: ['formula'], job: 'proof'},
    {id: 'shapes', title: 'Five body shapes, one fix each', shots: ['hourglass', 'pear', 'apple', 'rectangle', 'inverted'], job: 'demo'},
    {id: 'secret', title: 'The over-50 secret: tailoring', shots: ['secret', 'fit'], job: 'payoff'},
    {id: 'ask', title: 'Comment JUMPSUIT', shots: ['cta'], job: 'ask'},
  ],
  shots,
};
writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 1) + '\n');
console.log(`storyboard.json: ${shots.length} shots${voice ? '' : ' (no voice yet: times estimated)'}`);
