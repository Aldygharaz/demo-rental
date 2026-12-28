"""Lampu studio dengan empat daun. Kepala sedikit menoleh, kecuali untuk siluet."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
SIL = LOD == "siluet"; toleh = 0 if SIL else -20; Y = .46
K = T((0, 0, Y)) @ R(toleh, "Z") @ R(90, "X")  # z lokal = arah cahaya
putar([(.05, -.232), (.15, -.23), (.186, -.216), (.2, -.19), (.206, -.18), (.206, .06), (.222, .07)], "satin", K); tutup(.052, -.232, "satin", K @ T((0, 0, -.464)) @ R(180, "X"))
for i in range(6):                                                                 # sirip pendingin
    z = -.165 + i * .033; putar([(.206, z), (.2235, z + .002), (.2235, z + .013), (.206, z + .015)], "tombol", K)
putar([(.222, .07), (.242, .074), (.244, .08), (.244, .122), (.24, .128), (.21, .13), (.206, .124), (.2, .112)], "tombol", K)
putar([(.2, .112), (.195, .11)], "logam", K)
if D:                                                                              # kaca fresnel
    p = []
    for i in range(9): r = .195 - i * .0205; p += [(r, .108 + .006 * (i > 0)), (r - .019, .108)]
    putar(p + [(.004, .112)], "cahaya", K, 60)
else: tutup(.196, .109, "cahaya", K, .008)
def daun(w, a, buka):
    P = K @ R(a, "Z") @ T((0, .222, .124)) @ R(buka, "X")
    prisma(bidang([(-w / 2, 0), (w / 2, 0), (w / 2 + .055, .165), (w / 2 + .045, .175), (-w / 2 - .045, .175), (-w / 2 - .055, .165)]), 0, .007, 0, "satin", P)
    batang(P @ Vector((-w / 2, 0, .003)), P @ Vector((w / 2, 0, .003)), .009, "tombol", n=12 if D else 6)
    if D:
        for k in (-1, 1): prisma(bulat(.03, .04, .004), .006, .011, .001, "logam", P @ T((k * w * .32, .022, 0)), False, 1)
sudut = 6 if SIL else 32
daun(.3, 0, sudut); daun(.3, 180, sudut)
if not SIL: daun(.23, 90, sudut); daun(.23, -90, sudut)
# belakang: sakelar, putaran terang, kabel
P = K @ T((0, 0, -.232)) @ R(180, "X")
if D:
    prisma(bulat(.075, .036, .006), 0, .008, .002, "dalam", P @ T((0, .075, -.002)), False, 1); prisma(bulat(.03, .024, .003), .006, .014, .002, "tombol", P @ T((-.014, .075, 0)), False, 1)
gerigi(.032, 0, .026, 24 if D else 12, .002, "tombol", P @ T((0, -.02, 0))); tutup(.0325, .026, "tombol", P @ T((0, -.02, 0)), n=24 if D else 12)
batang(P @ Vector((0, -.1, -.01)), P @ Vector((0, -.1, .035)), .014, "karet")
# garpu
x = .272; G = T((0, 0, 0)) @ R(toleh, "Z")
g = lambda *v: G @ Vector(v)
for k in (-1, 1):
    balok_ = prisma(bulat(.036, .012, .004), .13, Y + .03, .003, "logam", G @ T((k * x, 0, 0)) @ R(90, "Z"))
    W = G @ T((k * (x + .004), 0, Y)) @ R(90 * k, "Y")
    gerigi(.034, .002, .03, 20 if D else 10, .004, "tombol", W); tutup(.0355, .03, "tombol", W, .003, 20 if D else 10)
    batang(g(k * .2, 0, Y), g(k * x, 0, Y), .014, "logam", n=16 if D else 8)
prisma(bulat(x * 2 + .012, .036, .004), .12, .133, .003, "logam", G)
batang((0, 0, .03), (0, 0, .122), .028, "tombol"); gerigi(.032, .06, .09, 18 if D else 10, .003, "karet", T((0, 0, 0)))
A0 = T((0, 0, 0)); putar([(.196, 0), (.2, .005), (.2, .02), (.192, .03), (.07, .036), (.034, .046), (.028, .05)], "satin", A0)
selesai()
