# Milan walk-out reel (GFS "shop the look")

Your four Milan looks in the cream magazine spread. In each look you step out of the photo and off the page
(look 02 is a real walking clip, cut out), and one real accessory comes to life: it lifts out of its photo on
the right page, turns in the air, then settles back. Your outfit is on the left, the pieces to shop are on the
right, and the reel ends on "Shop the look" (every piece, linked on LTK) and the GFS logo.

- `GFS-milan-walkout-reel-GALLERIA.mp4`: version A, the faded Galleria behind every look.
- `GFS-milan-walkout-reel-STOCK-duomo.mp4`: version B, the Duomo photo behind the intro, looks 01 and 03, and the shop page.
  Both are 1080×1920, 30 fps, 35.6 s, and silent so you can add trending audio in Instagram.
- `reel/build.mjs`: all the copy and pieces live in the `LOOKS` list at the top. Edit it, then run `node build.mjs`
  in `reel/` and render (`npm run render`).
- `reel/assets/img/`: your look photos (`lookN.png`), the cut-outs of you (`lookN-cut.png`), the piece shots,
  and the backdrops (`bg-lookN.jpg`).
- `src/` and `cut/`: the uncropped frames taken from the earlier GFS LTK magazine reel, and the full cut-outs.

## Backgrounds
Pick one when you build: `BG=galleria node build.mjs` (default: each look's own photo, blurred and faded) or
`BG=stock node build.mjs` (`bg-duomo.jpg`, made from your Duomo photo in `src/originals/`, for every look that has
`stock:` set in `build.mjs`, plus the intro and shop pages). Any other stock photo works the same way: save it in
`assets/img/` and point `stock:` at it.

## A new post every day (Global Fashion Stylist news)
The book is the Global Fashion Stylist magazine: the masthead sits above every spread. Change the edition line with
`EDITION="PARIS EDITION" node build.mjs`. Send each look as two photos, with and without the accessories.

1. For each look, run `python3 prep_look.py <full-length photo> <look number>` in `reel/`. It crops the photo
   tall around you and writes the cut-out, the soft frame photo and the faded backdrop.
2. Save the piece shots (product photos, or crops of your photo) in `reel/assets/img/`.
3. In `build.mjs`, edit `LOOKS`. `acc` picks the piece that lifts off the page (cut it out with rembg to
   `l<N>-acc.png`, same crop as the piece photo); `video` swaps the still for a walking clip
   (cut out with `npx hyperframes remove-background clip.mp4 -o assets/img/clip.webm`). Also set: title, sub-line, note, the hero piece (brand, name, price) and the small pieces.
   Two to four looks all work; the shop page fills itself from the same list.
   **Dress her (v4):** to have an accessory fly off the page and onto her, make a white-on-black mask of it
   the size of `assets/img/look<N>.png`, run `python3 unwear.py <N> mask.png`, and set `wear: { piece: k }`
   on that look (k = the piece it flies from; 0 is the hero). unwear.py paints the item out of the photo
   (LaMa, model at `~/models/lama_fp32.onnx`), keeps the dressed photo for the intro and shop pages, and
   saves the item alone in place (`look<N>-wear.png` + `.json`).
4. Run `node build.mjs`, then render: `npx hyperframes render -o ../today.mp4` (from the HyperFrames plugin).

## The white suit (look 01)
The Reiss white blazer is the hero piece. To change it, replace `l1-reiss-blazer.jpg`
or edit `hero` in the first look.

## Sharper photos
Look 03 uses your full-resolution photo (`src/originals/look3-camel-full.png`), so it is full length and sharp.
Looks 01, 02 and 04 still come from frames of the earlier reel (about 430 px wide, with the notes cropped off).
Their original photos would make those walk-outs as sharp as look 03.

## Ideas for the next versions
Give each look its own accessory moment, and vary them from post to post:
- the hat flies off the accessory page and lands on your head;
- a bag lifts out of the page and unzips (needs a clean shot of it open as well as closed);
- shoes step down off the page, sunglasses fold open, a scarf unfurls.

Every accessory and outfit image must be clean: product shots on white or clean crops, with no hands, notes or text.
For a "put it on" moment (the hat), a photo of you without the item, or a clip of you putting it on, looks most real.
