"""Take an accessory out of a look photo, so it can fly in from the shop page and be put back on.

    python3 unwear.py <look number> <mask.png>

<mask.png> is a black-and-white mask the size of assets/img/look<N>.png, white where the accessory is.
Writes into assets/img/:
  look<N>-dressed.png / look<N>-cut-dressed.png   the untouched photo and cut-out (intro and shop pages)
  look<N>.png / look<N>-soft.jpg / look<N>-cut.png  the photo with the accessory painted out (the walk-out)
  look<N>-wear.png                                 the accessory alone, in place, on a transparent canvas
Needs the LaMa inpainting model at ~/models/lama_fp32.onnx (huggingface.co/Carve/LaMa-ONNX) and rembg.
"""
import sys, shutil, json
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter
from rembg import remove, new_session

IMG = Path(__file__).parent / "assets" / "img"
lama = ort.InferenceSession(str(Path.home() / "models" / "lama_fp32.onnx"))


def inpaint(im: Image.Image, mask: Image.Image, pad: int = 40) -> Image.Image:
    """LaMa works on 512x512: run it on a square window around the mask, then paste the result back."""
    x0, y0, x1, y1 = mask.getbbox()
    side = max(x1 - x0, y1 - y0) + 2 * pad
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    bx = max(0, min(im.width - side, cx - side // 2)); by = max(0, min(im.height - side, cy - side // 2))
    side = min(side, im.width, im.height)
    win = im.crop((bx, by, bx + side, by + side)).resize((512, 512), Image.LANCZOS)
    mw = mask.crop((bx, by, bx + side, by + side)).resize((512, 512), Image.NEAREST)
    a = np.asarray(win).astype(np.float32).transpose(2, 0, 1)[None] / 255
    m = (np.asarray(mw) > 127).astype(np.float32)[None, None]
    out = lama.run(None, {"image": a, "mask": m})[0][0].transpose(1, 2, 0)
    out = out if out.max() > 2 else out * 255
    filled = Image.fromarray(np.clip(out, 0, 255).astype("uint8")).resize((side, side), Image.LANCZOS)
    res = im.copy()
    soft = mask.filter(ImageFilter.GaussianBlur(3))
    res.paste(filled, (bx, by), soft.crop((bx, by, bx + side, by + side)))
    return res


def save_wear(look: Image.Image, mask: Image.Image, n: int) -> None:
    """The accessory alone, in place, with small holes in the mask closed and a soft edge;
    its box goes to look<N>-wear.json for build.mjs."""
    solid = mask.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    wear = look.convert("RGBA"); wear.putalpha(solid.filter(ImageFilter.GaussianBlur(1.2)))
    wear.save(IMG / f"look{n}-wear.png")
    (IMG / f"look{n}-wear.json").write_text(json.dumps({"box": list(solid.getbbox()), "w": look.width, "h": look.height}))


def main(n: int, mask_path: str) -> None:
    look = Image.open(IMG / f"look{n}.png").convert("RGB")
    mask = Image.open(mask_path).convert("L").resize(look.size)
    if not (IMG / f"look{n}-dressed.png").exists():
        shutil.copy(IMG / f"look{n}.png", IMG / f"look{n}-dressed.png")
        shutil.copy(IMG / f"look{n}-cut.png", IMG / f"look{n}-cut-dressed.png")
    # the accessory alone, with a soft edge, in place
    save_wear(look, mask, n)
    # paint it out (a slightly bigger mask so no edge of it is left), then cut her out again
    big = mask.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MaxFilter(15))
    clean = inpaint(look, big)
    clean.save(IMG / f"look{n}.png")
    clean.filter(ImageFilter.GaussianBlur(14)).save(IMG / f"look{n}-soft.jpg", quality=90)
    remove(clean, session=new_session("birefnet-general-lite")).save(IMG / f"look{n}-cut.png")
    print(f"look {n}: accessory painted out; look{n}-wear.png holds it")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(int(sys.argv[1]), sys.argv[2])
