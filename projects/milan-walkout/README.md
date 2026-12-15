# Milan walk-out reel (GFS "shop the look")

Your four Milan looks in the cream magazine spread. In each look you step out of the photo and off the page,
with a cream-and-gold silk scarf spiralling around you. Your outfit is on the left, the pieces to shop are on the
right, and the reel ends on "Shop the look" (every piece, linked on LTK) and the GFS logo.

- `GFS-milan-walkout-reel.mp4`: the rendered reel (1080×1920, 30 fps, 35.6 s, silent so you can add trending audio in Instagram).
- `reel/build.mjs`: all the copy and pieces live in the `LOOKS` list at the top. Edit it, then run `node build.mjs`
  in `reel/` and render (`npm run render`).
- `reel/assets/img/`: your look photos (`lookN.png`), the cut-outs of you (`lookN-cut.png`), the piece shots,
  and the backdrops (`bg-lookN.jpg`).
- `src/` and `cut/`: the uncropped frames taken from the earlier GFS LTK magazine reel, and the full cut-outs.

## Backgrounds
`bg-duomo.jpg` (built from your Duomo photo in `src/originals/`) sits behind the intro, looks 01 and 03 and the shop page;
looks 02 and 04 use the blurred Galleria (`bg-look2.jpg`, `bg-look4.jpg`). Set `bg` on a look in `build.mjs` to change it.

## The white suit (look 01)
The Reiss white blazer is the hero piece. To change it, replace `l1-reiss-blazer.jpg`
or edit `hero` in the first look.

## Sharper photos
Look 03 uses your full-resolution photo (`src/originals/look3-camel-full.png`), so it is full length and sharp.
Looks 01, 02 and 04 still come from frames of the earlier reel (about 430 px wide, with the notes cropped off).
Their original photos would make those walk-outs as sharp as look 03.
