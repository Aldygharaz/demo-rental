"""Tripod video dengan kepala dan gagang."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
ATS = T((0, 0, 0))
for i, a in enumerate((31, 149, 270)):  # dua kaki ke depan, satu ke belakang
    c, s = math.cos(math.radians(a)), -math.sin(math.radians(a))
    p = lambda t, dx=0: Vector((c * (.05 + .35 * t), s * (.05 + .3 * t), .735 - .72 * t))
    batang(p(0), p(.42), .03, "satin"); batang(p(.4), p(.455), .037, "logam"); batang(p(.44), p(.72), .0235, "tombol"); batang(p(.705), p(.75), .031, "logam")
    batang(p(.74), p(.955), .018, "satin"); batang(p(.94), p(1), .021, "karet", .03)
    batang(p(.05), p(.23), .0345, "karet")                                          # busa pegangan
    if D:
        for t in (.427, .727): q = p(t); balok(.022, .05, .016, q.x + c * .036, q.y + s * .036, q.z, .004, "tombol")
    batang(p(.47), (0, 0, .43), .0065, "logam", n=8 if D else 5)                    # penguat tengah
putar([(.03, .40), (.036, .405), (.036, .455), (.03, .46)], "tombol", ATS); tutup(.031, .4, "tombol", T((0, 0, .8)) @ R(180, "X"))
batang((0, 0, .3), (0, 0, .88), .0195, "logam"); batang((0, 0, .285), (0, 0, .305), .026, "karet")
putar([(.05, .69), (.075, .7), (.078, .712), (.078, .75), (.07, .765), (.045, .775), (.04, .8), (.026, .806)], "satin", ATS); tutup(.0505, .69, "satin", T((0, 0, 1.38)) @ R(180, "X"))
for a in (31, 149, 270): balok(.05, .05, .05, .062 * math.cos(math.radians(a)), -.062 * math.sin(math.radians(a)), .728, .01, "tombol")
W = T((.036, 0, .785)) @ R(90, "Y"); gerigi(.017, 0, .03, 14 if D else 8, .003, "tombol", W); tutup(.0185, .03, "tombol", W, n=14 if D else 8)
# kepala
gerigi(.052, .845, .868, 40 if D else 18, .002, "tombol", ATS); putar([(.045, .84), (.053, .845)], "logam", ATS); putar([(.053, .868), (.05, .874), (.03, .876)], "logam", ATS)
prisma(bulat(.105, .12, .02), .874, .955, .01, "satin")
for k in (-1, 1):
    W = T((k * .05, 0, .915)) @ R(90 * k, "Y"); putar([(.034, 0), (.034, .012), (.03, .016)], "tombol", W, 36 if D else 14); tutup(.0305, .016, "logam", W, n=36 if D else 14)
prisma(bulat(.17, .13, .012), .952, .97, .003, "pelat"); prisma(bulat(.24, .09, .01), .97, .985, .003, "satin"); prisma(bulat(.2, .07, .008), .984, .991, .002, "karet")
if D: putar([(.012, .99), (.012, 1.0), (.007, 1.008)], "logam", ATS, 16); tutup(.0072, 1.008, "logam", ATS, n=16)
a, b = Vector((.055, -.01, .9)), Vector((.345, -.1, .785)); d = (b - a)
batang(a, a + d * .72, .0105, "logam"); batang(a + d * .66, b, .02, "karet", .022)
batang((.04, -.005, .9), a + d * .06, .018, "tombol")
selesai()
