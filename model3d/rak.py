"""Cahaya rak: dinding dan alas satu tingkat, dengan dan tanpa papan di atasnya."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
gpu(); cahaya(); L, H = 1.72, 1.12
f = persegi("alas", [(-L, -.475, 0), (L, -.475, 0), (L, .475, 0), (-L, .475, 0)]); w = persegi("dinding", [(-L, .475, 0), (L, .475, 0), (L, .475, H), (-L, .475, H)])
for k in (-1, 1): persegi("sisi", [(k * L, -.475, -.3), (k * L, .475, -.3), (k * L, .475, H + .3), (k * L, -.475, H + .3)])
atas = [persegi("papan", [(-L, -.475, H), (L, -.475, H), (L, .475, H), (-L, .475, H)]), persegi("rel", [(-L, -.47, H), (L, -.47, H), (L, -.47, H + .4), (-L, -.47, H + .4)])]
h = []
for ada in (0, 1):
    for q in atas: q.hide_render = not ada
    h += [panggang_bidang(w, "w", 256, 128, 256), panggang_bidang(f, "f", 256, 128, 256)]
np.save(os.path.join(HASIL, "rak.npy"), np.stack(h))
