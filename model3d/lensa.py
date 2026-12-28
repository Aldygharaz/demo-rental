"""Lensa zoom. Sumbu lensa ke depan (-y); arah hadap di rak diatur app."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
A = DEPAN(0, .4, LZ)  # z lokal 0 = dudukan, .8 = depan
if D: tutup(.13, .012, "kaca", A @ R(180, "X") @ T((0, 0, -.024)), .012)
putar([(.13, .012), (.135, 0), (.168, 0), (.17, .004), (.17, .026)], "logam", A)
if D:
    for a in (20, 110, 200, 290): tutup(.007, .0008, "tombol", A @ R(a, "Z") @ T((.152, 0, 0)) @ R(180, "X"), n=10)
    for i in range(8): balok(.009, .006, .004, *(A @ R(60 + i * 8, "Z") @ Vector((.141, 0, .001))), .0008, "garis", 1)
putar([(.172, .022), (.186, .03), (.186, .1)], "satin", A); putar([(.1875, .1), (.1875, .112)], "garis", A); putar([(.186, .112), (.186, .15), (.196, .17), (.226, .196)], "satin", A)
putar([(.226, .196), (.236, .2), (.238, .206)], "tombol", A)
gerigi(.238, .206, .372, 60 if D else 26, .009, "karet", A)                       # gelang zoom
putar([(.238, .372), (.241, .376), (.241, .434), (.236, .438)], "tombol", A)       # skala
putar([(.232, .438), (.232, .446)], "dalam", A)
putar([(.236, .446), (.244, .45), (.246, .456)], "satin", A)
gerigi(.247, .456, .62, 66 if D else 28, .0095, "karet", A)                       # gelang fokus
putar([(.247, .62), (.254, .626), (.254, .646)], "satin", A); putar([(.2555, .646), (.2555, .653)], "garis", A)
putar([(.254, .653), (.256, .68), (.284, .776), (.287, .79), (.285, .8), (.274, .8), (.266, .79), (.25, .72), (.236, .712)], "satin", A)
putar([(.236, .712), (.206, .708), (.203, .69), (.2, .688)], "dalam", A)
tutup(.201, .684, "kaca", A, .034)
for i, s in enumerate(("24", "35", "50", "70")): teks(s, .034, A @ R(30 - i * 20, "Z") @ T((0, .2416, .405)) @ R(-90, "X") @ R(180, "Z"))
def melingkar(isi, rad, mulai, langkah, uk, z):
    for i, h in enumerate(isi):
        if h != " ": teks(h, uk, A @ R(mulai - i * langkah, "Z") @ T((0, rad, z)))
melingkar("24-70mm 1:2.8", .2215, 33, 5.4, .02, .7112); melingkar("Ø77", .2215, 186, 6, .02, .7112)
# sakelar AF/MF di sisi kiri lensa
S = A @ R(90, "Z") @ T((0, .184, .066)) @ R(-90, "X")
prisma(bulat(.075, .056, .008), 0, .008, .002, "tombol", S, False, 1); prisma(bulat(.024, .018, .005), .006, .017, .003, "logam", S @ T((-.012, 0, 0)), False, 1)
# rebah di atas rak: bertumpu pada mulut dan gelang fokus

# rebah di rak: mulut dan gelang fokus menyentuh alas
m = math.degrees(math.atan2(.287 - .2565, .18))
selesai(T((0, -.4, 0)) @ R(-m * .5, "X") @ T((0, .4, 0)))
