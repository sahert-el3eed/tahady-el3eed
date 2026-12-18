from PIL import Image
import numpy as np
from scipy import ndimage as nd
from glob import glob

SRC = {'ninja':'9539bf18','fire':'1862d376','star':'90626c6a','king':'51ce7874','alien':'66fabae1'}

def build(k, pre):
    im = Image.open(glob('/downloads/' + pre + '*.jpg')[0]).convert('RGB')
    a = np.array(im); v = a.astype('int16'); lo = v.min(2); span = np.ptp(v, axis=2)
    light = (lo >= 228) & (span <= 20)
    lab, _ = nd.label(light)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(border))
    # one defringe pass: pale neutral pixels touching the removed background
    edge = nd.binary_dilation(bg, iterations=1) & ~bg
    bg |= edge & (lo >= 226) & (span <= 22)
    # enclosed background holes (between legs, arm gaps): flat pale, not white costume trim
    enc = light & ~bg
    el, en = nd.label(enc); sizes = np.bincount(el.ravel())
    holes = []
    for i in range(1, en + 1):
        if sizes[i] < 120: continue
        vals = lo[el == i]
        if np.median(vals) >= 241 and vals.std() <= 6: holes.append(i)
    bg |= np.isin(el, holes)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([a, alpha]), 'RGBA')
    box = Image.fromarray(alpha).getbbox()
    out = out.crop(box)
    out.save('art/shop/lk-%s.png' % k, optimize=True)
    h, w = np.array(out).shape[:2]
    print(k, 'crop', box, 'size', out.size, 'aspect', round(w / h, 3),
          'kept near-white px', int(((np.array(out)[:, :, :3].min(2) >= 238) & (np.array(out)[:, :, 3] > 0)).sum()))

for k, pre in SRC.items():
    build(k, pre)
