"""Bodi kamera. Lihat alat.py untuk cara menjalankan."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *

# ---------- badan ----------
prisma(bulat(.9, .232, .075), 0, .052, .012, "satin")
prisma(bulat(.892, .224, .071), .045, .392, 0, "kulit")
prisma(bulat(.9, .232, .075), .388, .5, .02, "pelat")
prisma(bulat(.17, .15, .06, -.334, -.118), .022, .386, .022, "kulit")           # gagang
prisma(bulat(.094, .05, .022, -.325, .122), .2, .37, .012, "karet")               # sandaran jempol
# punuk prisma
bm = bmesh.new(); L = []
for y, k, zt in ((-.128, 1, .632), (-.02, .97, .648), (.118, .86, .632)):
    L.append([bm.verts.new((LX + x * k, y, z)) for x, z in ((-.182, .47), (.182, .47), (.17, .502), (.115, zt - .022), (.088, zt), (-.088, zt), (-.115, zt - .022), (-.17, .502))])
for a, b in zip(L, L[1:]):
    for i in range(8): bm.faces.new((a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]))
bm.faces.new(L[0]); bm.faces.new(L[-1])
bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .3 or True and len(e.link_faces) == 2 and e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) > .3], offset=.007, segments=2 if D else 1, profile=.5, affect="EDGES")
jadi(bm, "pelat")
# dudukan flash
balok(.12, .1, .014, LX, .0, .652, .003, "satin")
for k in (-1, 1):
    balok(.012, .1, .022, LX + k * .056, 0, .663, .002, "logam", 1); balok(.024, .1, .006, LX + k * .05, 0, .675, .0015, "logam", 1)
if D: balok(.05, .055, .004, LX, .0, .661, .001, "logam", 1); [tutup(.005, .6635, "satin", ATAS(LX + x, y, 0), n=10) for x, y in ((0, 0), (-.014, .016), (.014, .016))]
# tombol putar atas
def dial(x, y, r, t, n, mat="tombol"):
    A = ATAS(x, y, .498)
    putar([(r * 1.06, 0), (r * 1.06, .006), (r * .97, .008)], "logam", A, 48 if D else 20)
    gerigi(r * .96, .008, t, n if D else n // 2, r * .05, mat, A)
    putar([(r * .965, t - .001), (r * .93, t + .004), (r * .86, t + .005)], mat, A, 48 if D else 20); tutup(r * .865, t + .005, mat, A, n=48 if D else 20)
dial(-.235, .005, .062, .05, 40); dial(.325, .005, .076, .046, 48)
for i, s in enumerate(("B", "1", "8", "30", "60", "125", "250", "500", "1k")): teks(s, .0165, ATAS(-.235, .005, .5538) @ R(-i * 40, "Z") @ T((0, .042, 0)))
for i, s in enumerate(("0", "+1", "+2", "+3", "-3", "-2", "-1")): teks(s, .021, ATAS(.325, .005, .5498) @ R(-(i * 32 + (0 if i < 4 else 72)), "Z") @ T((0, .053, 0)))
A = ATAS(-.372, -.035, .498)                                                       # tombol rana
putar([(.04, 0), (.04, .007), (.033, .012), (.027, .012)], "logam", A, 40 if D else 18)
putar([(.026, .006), (.026, .02), (.021, .024)], "logam", A, 40 if D else 18); tutup(.0215, .024, "logam", A, -.004, 40 if D else 18)
putar([(.02, 0), (.02, .012), (.017, .014)], "tombol", ATAS(-.395, .045, .498), 28 if D else 12); tutup(.0172, .014, "tombol", ATAS(-.395, .045, .498), n=28 if D else 12)
# telinga tali
for k in (-1, 1):
    balok(.02, .034, .05, k * .455, 0, .425, .006, "logam")
    if D:
        bm = bmesh.new(); g = [[bm.verts.new(((.021 + .0032 * math.cos(b)) * math.cos(a), .0032 * math.sin(b), (.021 + .0032 * math.cos(b)) * math.sin(a))) for b in (0, 1.257, 2.513, 3.77, 5.027)] for a in [i / 24 * 2 * PI for i in range(24)]]
        for i in range(24):
            for j in range(5): bm.faces.new((g[i][j], g[(i + 1) % 24][j], g[(i + 1) % 24][(j + 1) % 5], g[i][(j + 1) % 5]))
        jadi(bm, "logam", T((k * .472, 0, .408)) @ R(k * 12, "Y"))
# depan: tuas dan lampu kecil
A = DEPAN(-.215, -.108, .345); putar([(.021, 0), (.021, .022), (.017, .027)], "logam", A, 32 if D else 14); tutup(.0172, .027, "tombol", A, .003, 32 if D else 14)
A = DEPAN(.305, -.108, .115); putar([(.024, 0), (.024, .018), (.02, .023)], "logam", A, 32 if D else 14); tutup(.0202, .023, "logam", A, .002, 32 if D else 14)
A = DEPAN(.36, -.112, .44); putar([(.016, 0), (.016, .008), (.012, .009)], "satin", A, 28 if D else 12); tutup(.0122, .007, "layar", A, .002, 28 if D else 12)
# ---------- belakang ----------
B0 = BELAKANG(0, .112, 0)
prisma(bulat(.44, .29, .016, -.06, .212), 0, .014, .004, "satin", B0, False)
prisma(bulat(.405, .255, .008, -.06, .212), .008, .0165, .0012, "layar", B0, False, 1)
W = BELAKANG(-.335, .112, .13)
gerigi(.05, .002, .013, 44 if D else 16, .003, "tombol", W); putar([(.05, .012), (.047, .015), (.03, .013), (.027, .009)], "tombol", W, 48 if D else 18); putar([(.024, .006), (.024, .016), (.021, .018)], "satin", W, 32 if D else 14); tutup(.0212, .018, "satin", W, n=32 if D else 14)
for x, z in ((-.255, .335), (-.21, .335), (-.255, .052 + .02), (.27, .335), (.225, .335)):
    A = BELAKANG(x, .112, z); putar([(.0155, 0), (.0155, .008), (.0125, .0105)], "tombol", A, 24 if D else 10); tutup(.0127, .0105, "tombol", A, n=24 if D else 10)
prisma(bulat(.17, .098, .024, -LX, .565), 0, .036, .012, "karet", BELAKANG(0, .108, 0), False)
prisma(bulat(.105, .056, .008, -LX, .565), .03, .0375, .001, "layar", BELAKANG(0, .108, 0), False, 1)
gerigi(.017, 0, .016, 20 if D else 10, .002, "tombol", T((LX + .165, .06, .565)) @ R(90, "Y"))
tutup(.017, .016, "tombol", T((LX + .165, .06, .565)) @ R(90, "Y"), n=20)
# pintu samping
prisma(bulat(.074, .25, .01, 0, .215), 0, .005, .002, "satin", T((.446, .0, 0)) @ R(90, "Z") @ R(90, "X"), False, 1)
# ---------- lensa ----------
A = DEPAN(LX, -.11, LZ); r = .205
putar([(.232, 0), (.232, .012), (.226, .018), (.205, .018)], "pelat", A)
putar([(.198, .016), (.198, .03)], "logam", A)
putar([(.19, .03), (.196, .034), (.196, .07)], "satin", A); putar([(.1975, .07), (.1975, .076)], "garis", A)
putar([(.196, .076), (.196, .09), (.204, .094)], "satin", A)
gerigi(.204, .094, .146, 46 if D else 22, .0075, "karet", A)
putar([(.204, .146), (.2, .15), (.2, .182), (.205, .186)], "tombol", A)
gerigi(.207, .186, .262, 52 if D else 24, .0085, "karet", A)
putar([(.207, .262), (.216, .268), (.216, .276), (.221, .28), (.224, .31), (.222, .314), (.2135, .314), (.21, .306), (.186, .296), (.184, .288)], "satin", A)
putar([(.184, .288), (.153, .286), (.15, .276)], "dalam", A)
tutup(.151, .272, "kaca", A, .02)
for i, s in enumerate(("16", "11", "8", "5.6", "4", "2.8", "1.8")): teks(s, .021, A @ R(39 - i * 13, "Z") @ T((0, .2006, .166)) @ R(-90, "X") @ R(180, "Z") @ R(0, "Z"))
def melingkar(isi, rad, mulai, langkah, uk, z):
    for i, h in enumerate(isi):
        if h != " ": teks(h, uk, A @ R(mulai - i * langkah, "Z") @ T((0, rad, z)))
melingkar("50mm 1:1.8", .169, 32, 7, .019, .2885); melingkar("Ø55", .169, 187, 7, .019, .2885)

selesai()
