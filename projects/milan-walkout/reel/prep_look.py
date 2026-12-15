"""Turn one full-length photo into everything a look needs in the reel.

    python3 prep_look.py <photo> <look number>     e.g.  python3 prep_look.py ~/today/coat.jpg 3

Writes into assets/img/:
  look<N>.png       the photo, cropped tall around you (720 x 1600)
  look<N>-cut.png   you, cut out (the part that walks off the page)
  look<N>-soft.jpg  the blurred photo left behind in the frame
  bg-look<N>.jpg    the faded Galleria-style backdrop made from the photo's own top (1080 x 1920)

Needs: pip install "rembg[cpu]" pillow  (the cut-out model downloads once, about 50 MB).
Then edit that look's copy and pieces in build.mjs, run `node build.mjs`, and render.
"""
import sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageEnhance
from rembg import remove, new_session

OUT = Path(__file__).parent / "assets" / "img"
W, H = 720, 1600  # every look photo is the same tall shape


def main(photo: str, n: int) -> None:
    im = Image.open(photo).convert("RGB")
    s = new_session("birefnet-general-lite")

    # find you in the photo first, so the tall crop is centred on you
    probe = im.copy()
    probe.thumbnail((900, 900))
    box = remove(probe, session=s).getbbox()
    k = im.width / probe.width
    cx = (box[0] + box[2]) / 2 * k

    # tall crop at the photo's full height
    cw = round(im.height * W / H)
    if cw > im.width:  # a narrow photo: use its full width and crop the height instead
        ch = round(im.width * H / W)
        top = max(0, min(im.height - ch, round(box[1] * k) - round(ch * 0.08)))
        crop = im.crop((0, top, im.width, top + ch))
    else:
        left = max(0, min(im.width - cw, round(cx - cw / 2)))
        crop = im.crop((left, 0, left + cw, im.height))
    look = crop.resize((W, H), Image.LANCZOS)
    look.save(OUT / f"look{n}.png")
    look.filter(ImageFilter.GaussianBlur(14)).save(OUT / f"look{n}-soft.jpg", quality=90)
    remove(look, session=s).save(OUT / f"look{n}-cut.png")

    # faded backdrop from the top of the photo (the dome / the architecture), blurred
    top = crop.crop((0, 0, crop.width, round(crop.height * 0.62)))
    sc = max(1080 / top.width, 1920 / top.height)
    top = top.resize((round(top.width * sc) + 1, round(top.height * sc) + 1), Image.LANCZOS)
    x = (top.width - 1080) // 2
    bg = top.crop((x, 0, x + 1080, 1920)).filter(ImageFilter.GaussianBlur(14))
    bg = ImageEnhance.Color(ImageEnhance.Brightness(bg).enhance(1.04)).enhance(0.85)
    bg.save(OUT / f"bg-look{n}.jpg", quality=88)
    print(f"look {n}: wrote look{n}.png, look{n}-cut.png, look{n}-soft.jpg, bg-look{n}.jpg")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], int(sys.argv[2]))
