"""
Make a drone-ready portrait from any photo:  cut out the person, convert to a high-contrast
monochrome image, feather the edges. Output goes to public/assets/portraits/.

  pip install rembg onnxruntime opencv-python pillow numpy
  python tools/prepare_portrait.py my_photo.jpg public/assets/portraits/mine.jpg --crop 100,50,700,800

--crop x0,y0,x1,y1 (optional) = head-and-shoulders area of the ORIGINAL photo (pixels). Crop tightly on the face:
the closer the face, the more drones land on her features. Then add the file to PORTRAITS in src/config.js.
(The first run downloads a ~170 MB background-removal model.)
"""
import argparse, cv2, numpy as np
from PIL import Image
from rembg import remove

ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--crop'); ap.add_argument('--height', type=int, default=960)
a = ap.parse_args()
img = Image.open(a.src).convert('RGB')
if a.crop: img = img.crop(tuple(int(v) for v in a.crop.split(',')))
mask = np.asarray(remove(img, only_mask=True))
im = cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2BGR)
s = a.height / im.shape[0]
im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_LANCZOS4); m = cv2.resize(mask, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)
mk = np.clip((cv2.GaussianBlur(m, (0, 0), 2).astype(np.float32) / 255 - .35) / .4, 0, 1)
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); sub = g[mk > .5]; lo, hi = np.percentile(sub, 1), np.percentile(sub, 99.5)
g = np.clip((g.astype(np.float32) - lo) / (hi - lo), 0, 1)
cl = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(6, 6)).apply((g * 255).astype(np.uint8)).astype(np.float32) / 255
g = (.55 * cl + .45 * g) ** 0.85
g = np.clip(g + 1.1 * (g - cv2.GaussianBlur(g, (0, 0), 3)), 0, 1) * mk
h, w = g.shape; yy, xx = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(np.float32)
f = np.clip(d / (.09 * min(h, w)), 0, 1); g = g * (f * f * (3 - 2 * f))
Image.fromarray((g * 255).astype(np.uint8)).save(a.dst, quality=93, subsampling=0); print('saved', a.dst)
