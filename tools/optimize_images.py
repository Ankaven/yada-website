"""Crop the AI-generation watermark out of the bottom-right corner and export
web-optimised JPEGs for the Yada site."""
import os
from PIL import Image

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "img")

# name -> (max_width, jpeg_quality)
TARGETS = {
    "hero.png": (1920, 82),
    "about-hero.png": (1920, 82),
    "quality-lab.png": (1600, 82),
    "product-floss.png": (900, 84),
    "product-floss-picks.png": (900, 84),
    "product-interdental.png": (900, 84),
    "product-whitening.png": (900, 84),
    "product-toothbrush.png": (900, 84),
    "product-mouthwash.png": (900, 84),
    "product-clinic.png": (900, 84),
}

for filename, (max_w, quality) in TARGETS.items():
    path = os.path.join(SRC, filename)
    if not os.path.exists(path):
        print("missing", filename)
        continue
    im = Image.open(path).convert("RGB")
    w, h = im.size
    # The watermark sits in the bottom-right corner. Trim the bottom band
    # proportionally, then trim a matching sliver on the right so the frame
    # stays balanced.
    cut_bottom = int(h * 0.115)
    cut_right = int(w * 0.02)
    im = im.crop((0, 0, w - cut_right, h - cut_bottom))
    w, h = im.size
    if w > max_w:
        im = im.resize((max_w, round(h * max_w / w)), Image.LANCZOS)
    out = os.path.join(SRC, os.path.splitext(filename)[0] + ".jpg")
    im.save(out, "JPEG", quality=quality, optimize=True, progressive=True)
    print(f"{filename} -> {os.path.basename(out)} {im.size} {os.path.getsize(out)//1024}KB")
