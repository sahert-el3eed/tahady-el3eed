from PIL import Image
import numpy as np
from scipy import ndimage as nd
from glob import glob
import os, json

SRC = {
 'st-gold':   '/downloads/5ebde9cd662206099b5701f4ac8920ff9fcde7b7-3efb4e32-aea5dfa8.jpg',
 'st-black':  '/downloads/f2b9e3f2b0385c1de47473906cf9e53f47c79dae-435285bd-f1bf2edb.jpg',
 'st-cap':    '/downloads/075eddd8305feaa1a2e8a06dae285819b81b2e44-5b4034f0-5648298a.jpg',
 'st-silver': '/downloads/7a493a977245650e2fe6e2da13cc6d7d288038f7-3ba7fe0b-d8ba8cb6.jpg',
 'st-neon':   '/downloads/8dae679001593a96419c0b73a3c6e948eee73041-7d1e0cd9-46de605c.jpg',
}
CANVAS = {'st-gold':(512,192),'st-black':(512,192),'st-cap':(512,192),'st-silver':(512,1126),'st-neon':(512,1126)}

SRC['st-crown'] = glob('/downloads/43e4f988*.jpg')[0]
CANVAS['st-crown'] = (512,192)

def cut(key):
    rgb=np.asarray(Image.open(SRC[key]).convert('RGB'))
    a=rgb.astype(np.int16)
    low=a.min(2); span=np.ptp(a,axis=2)
    bgish=(low>=243)&(span<=10)
    labels,n=nd.label(bgish)
    edge=np.unique(np.r_[labels[0],labels[-1],labels[:,0],labels[:,-1]])
    parts=set(edge)-{0}
    if key in ('st-silver','st-neon'):
        parts.add(labels[755,960])
    if key=='st-crown':
        parts.update((150,154,152,197,195,177,48,4,118))
    parts.discard(0)
    matte=np.isin(labels,list(parts))
    # Only extend into adjoining washed-out neutral pixels, preserving bright artwork inland.
    expanded=nd.binary_dilation(matte,iterations=2)&(low>209)&(span<20)
    matte |= expanded
    alpha=np.where(matte,0,255).astype(np.uint8)
    out=np.dstack([rgb,alpha])
    bbox=Image.fromarray(alpha).getbbox()
    return out,bbox,matte.sum()

def build(key):
    arr, bbox, bgs = cut(key)
    im = Image.fromarray(arr,'RGBA').crop(bbox)
    cw,ch = CANVAS[key]
    sw,sh = im.size
    s = min(cw/sw, ch/sh)
    nw,nh = max(1,round(sw*s)), max(1,round(sh*s))
    r = im.resize((nw,nh), Image.LANCZOS)
    canvas = Image.new('RGBA',(cw,ch),(0,0,0,0))
    canvas.paste(r, ((cw-nw)//2, ch-nh))
    out = '/downloads/tahady/art/shop/%s.png' % key
    canvas.save(out)
    # stats
    aa = np.asarray(canvas)
    print(key, 'src', im.size, '->', (nw,nh), 'canvas', (cw,ch), 'bgpix', int(bgs), 'opaque', int((aa[:,:,3]>0).sum()))
    return out


for k in SRC: build(k)
