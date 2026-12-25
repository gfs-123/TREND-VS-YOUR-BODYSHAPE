# Love notes at the door

A cue-card declaration at the front door: three knocks, the door opens on her, and handwritten cards are turned one by one.
Each turned card wipes to a new place and look. 1080x1920, 24 fps, 31.5 s, two endings.

- `out/love-notes-gfs.mp4` (Live on Google Play) and `out/love-notes-ignite.mp4` (15 January, comment HER)
- `reel/notes.json`: the words, timings, backgrounds and the two final cards. Edit here to change the film.
- `reel/index.html` draws a frame, `reel/render.cjs` renders the frames, `reel/score.py` makes the soundtrack, `reel/mux.sh` joins them.

## Second reel: the comeback (38.5 s)

`out/love-notes-comeback.mp4`, words and timings in `reel/notes-comeback.json`, footage in `assets/comeback/`.
Cards 1-3 at home with a face mask and tea, 4-10 walking in Milan, 11-14 by the Christmas lights, last card held 4 s, then the phone with the logo.
Build it with `NOTES=notes-comeback.json V=comeback` set for render.cjs and score.py, then `reel/mux.sh comeback <work> <wav>`.
If you replace a clip, clear the work folder first: extracted frames are cached there by file name.

Rebuild: `WORK=/tmp/w V=gfs node reel/render.cjs`, `python3 reel/score.py <piano samples>/audio /tmp/w/mix.wav`, `reel/mux.sh gfs /tmp/w /tmp/w/mix.wav`.

Credits: original piano cue played with Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0). Door, knock and paper sounds: ElevenLabs.
Font: Covered By Your Grace (OFL). Her photos and clips are used as supplied; only cropped or slightly slowed.

## Launch v4 with sound (54.5 s)

`out/launch-v4-4x5-sound.mp4` and `out/launch-v4-9x16-sound.mp4`: her v4 cut (supplied silent, picture unchanged) with the piano cue timed to its
scenes (`reel/score-v4.json`). The 9:16 version is cropped to the footage, without the blurred side bars.

## Launch v5, 30 s

`out/launch-v5-30s.mp4`: her blank-card v5 clip (720x1280, silent, not stored here) lettered and cut to 30 s by `reel/letter/letter.py <src> <out>`.
Words, timings and gold accents are in `PLAN`; tracked card corners per frame are in `quads-v5.npz` (tied to that exact clip).
Music timing: `reel/score-v5.json`. Font: Caveat Brush (OFL).
