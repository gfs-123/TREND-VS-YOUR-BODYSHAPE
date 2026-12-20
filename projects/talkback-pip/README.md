# Talkback PiP format

A recurring post type: you talk (style for women over 50, trending moments) in a small window at the lower left
while the full-screen picture changes on every phrase, about every 3 seconds. Format notes:
`style/references/stylist-talkback-pip/reference.md`.

## Make an episode

1. Copy `episodes/day-02-statement-belt.json` and write the script as beats: one phrase and one picture each.
   - `src`: a picture we own, full-screen (path from the repo root)
   - `ref` + `credit`: an outside photo (in the episode's `assets` folder), shown small on cream with its credit
   - `need`: a picture still to make or shoot; the draft shows a labelled slot so the timing can be checked
   - `word`: optional big statement word; `cover: true` puts the beat on the hook grid
2. Add your video: `"talk": {"src": "path/to/video.mp4", "transcript": "path/to/transcript.json"}`.
   The transcript comes from `npx hyperframes transcribe <video> --model small.en`; words are matched to the
   script by position, so the beat lines must match what you actually said.
3. `node projects/talkback-pip/build.mjs projects/talkback-pip/episodes/<episode>.json`
   writes `out/<id>/`, a HyperFrames project: preview, check and render it there.

Without a video or transcript the timing is estimated from the word count (draft only).

## Second layout: cards

`--layout cards` (or `"layout": "cards"` in the episode) puts your video full-screen, filmed in a room with plenty
going on behind you, and floats each picture over you as a card, with one big italic word at a time as captions.
Modelled on lydiaahartley's reels (2026-12-20): about one card every 1.7 s. Output goes to `out/<id>-cards/`.
