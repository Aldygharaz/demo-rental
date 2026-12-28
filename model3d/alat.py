"""Alat bersama untuk semua model. Jalankan: blender -b --factory-startup -P bodi.py -- detail|ringan|siluet
Blender: x kanan, -y depan, z atas. Ekspor glTF mengubahnya menjadi +z depan, y atas."""
import bpy, bmesh, math, sys, os
import numpy as np
from mathutils import Matrix, Vector

JENIS = os.path.splitext(os.path.basename(sys.argv[sys.argv.index("-P") + 1]))[0]
LOD = sys.argv[sys.argv.index("--") + 1]
D = LOD == "detail"
SINI = os.path.dirname(os.path.abspath(__file__))
HASIL = os.path.join(SINI, "hasil")
TEKS = {"bodi": 1280, "lensa": 1280}.get(JENIS, 1024) if D else 512
POSE = {"lensa": -.8}.get(JENIS, 0)  # arah hadap di rak; sama dengan POSE di app/src/model.ts
PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection
potongan = []

# ---------- material: warna, kasar, logam, tekstur ----------
M = {
    "satin": ("#1d1f22", .46, 0, "halus"), "kulit": ("#17181a", .72, 0, "kulit"), "pelat": ("#74787d", .36, .75, "halus"),
    "karet": ("#101113", .78, 0, "halus"), "logam": ("#c9cbce", .24, 1, None), "tombol": ("#2b2e32", .42, .35, "halus"),
    "garis": ("#dcdcd8", .3, .9, None), "layar": ("#07080a", .07, 0, None), "kaca": ("#050608", .04, 0, "lensa"), "dalam": ("#0b0c0d", .85, 0, None), "cahaya": ("#f3efe4", .28, 0, None),
}
def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
LX, LZ, RK = {"lensa": (0, .287, .2)}.get(JENIS, (.05, .25, .15))  # sumbu dan jari-jari kaca
def bahan(nama):
    w, kasar, logam, pola = M[nama]
    m = bpy.data.materials.new(nama); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial"); p = n.new("ShaderNodeBsdfPrincipled"); em = n.new("ShaderNodeEmission"); em.name = "EM"
    l.new(p.outputs[0], out.inputs[0])
    geo = n.new("ShaderNodeNewGeometry")
    c = n.new("ShaderNodeRGB"); c.outputs[0].default_value = (*lin(w), 1); warna = c.outputs[0]
    k = n.new("ShaderNodeValue"); k.outputs[0].default_value = kasar; ks = k.outputs[0]
    if pola in ("halus", "kulit"):
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 9; t.inputs["Detail"].default_value = 2; l.new(geo.outputs["Position"], t.inputs["Vector"])
        r = n.new("ShaderNodeMapRange"); r.inputs[3].default_value = kasar - .04; r.inputs[4].default_value = kasar + .04; r.inputs[1].default_value = .3; r.inputs[2].default_value = .7
        l.new(t.outputs[0], r.inputs[0]); ks = r.outputs[0]
        if pola == "kulit":
            h = n.new("ShaderNodeTexVoronoi"); h.feature = "SMOOTH_F1"; h.inputs["Scale"].default_value = 100; h.inputs["Smoothness"].default_value = .35
        else:
            h = n.new("ShaderNodeTexNoise"); h.inputs["Scale"].default_value = 160
        l.new(geo.outputs["Position"], h.inputs["Vector"])
        b = n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .75 if pola == "kulit" else .05
        b.inputs["Distance"].default_value = .004 if pola == "kulit" else .001; b.invert = pola == "kulit"
        l.new(h.outputs[0], b.inputs["Height"]); l.new(b.outputs[0], p.inputs["Normal"])
        if pola == "kulit":
            g = n.new("ShaderNodeMapRange"); g.inputs[1].default_value = .0; g.inputs[2].default_value = .55; g.inputs[3].default_value = 1.25; g.inputs[4].default_value = .55
            l.new(h.outputs[0], g.inputs[0])
            v = n.new("ShaderNodeVectorMath"); v.operation = "SCALE"; l.new(warna, v.inputs[0]); l.new(g.outputs[0], v.inputs["Scale"]); warna = v.outputs[0]
    if pola == "lensa":  # lapisan kaca: pusat gelap, cincin kebiruan dan ungu tipis
        s = n.new("ShaderNodeVectorMath"); s.operation = "SUBTRACT"; l.new(geo.outputs["Position"], s.inputs[0]); s.inputs[1].default_value = (LX, 0, LZ)
        x = n.new("ShaderNodeVectorMath"); x.operation = "MULTIPLY"; l.new(s.outputs[0], x.inputs[0]); x.inputs[1].default_value = (1, 0, 1)
        ln = n.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; l.new(x.outputs[0], ln.inputs[0])
        r = n.new("ShaderNodeMapRange"); r.inputs[2].default_value = RK; l.new(ln.outputs["Value"], r.inputs[0])
        cr = n.new("ShaderNodeValToRGB"); l.new(r.outputs[0], cr.inputs[0]); e = cr.color_ramp.elements
        e[0].position = 0; e[0].color = (.002, .002, .003, 1); e[1].position = 1; e[1].color = (.003, .003, .004, 1)
        for q, w2 in ((.4, "#040405"), (.52, "#0b1420"), (.62, "#07090d"), (.84, "#110e1a"), (.93, "#060608")):
            z = e.new(q); z.color = (*lin(w2), 1)
        warna = cr.outputs[0]
    ao = n.new("ShaderNodeAmbientOcclusion"); ao.samples = 24; ao.inputs["Distance"].default_value = .16
    orm = n.new("ShaderNodeCombineColor"); l.new(ao.outputs["AO"], orm.inputs[0]); l.new(ks, orm.inputs[1]); orm.inputs[2].default_value = logam
    m["w"], m["o"] = "", ""
    aliran = {"warna": warna, "orm": orm.outputs[0]}
    def pilih(apa):
        if apa: l.new(aliran[apa], em.inputs[0]); l.new(em.outputs[0], out.inputs[0])
        else: l.new(p.outputs[0], out.inputs[0])
    return m, pilih
B = {k: bahan(k) for k in M}

# ---------- alat bentuk ----------
def jadi(bm, mat, mtx=None, uv=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if mtx: bm.transform(mtx)
    me = bpy.data.meshes.new(mat); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(mat, me); col.objects.link(o); me.materials.append(B[mat][0])
    o["uv"] = uv; potongan.append(o); return o
def bulat(w, d, r, cx=0, cy=0):
    """Persegi bersudut bulat; dikembalikan sebagai fungsi supaya tepinya bisa menciut rapi."""
    n = 7 if D else 3
    def titik(b):
        q = max(r - b, .0015); t = []
        for sx, sy, a in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)):
            t += [(cx + sx * (w / 2 - b - q) + q * math.cos(a + i / n * PI / 2), cy + sy * (d / 2 - b - q) + q * math.sin(a + i / n * PI / 2)) for i in range(n + 1)]
        return t
    return titik
def prisma(t, z0, z1, b, mat, mtx=None, bawah=True, seg=None):
    """Bidang t diangkat dari z0 ke z1; tepi atas (dan bawah) dibulatkan b."""
    k = (seg or (4 if D else 2)) if b else 0
    lapis = [(0, z0), (0, z1)] if not b else ([(b * (1 - math.sin(i / k * PI / 2)), z0 + b * (1 - math.cos(i / k * PI / 2))) for i in range(k + 1)] if bawah else [(0, z0)]) + [(b * (1 - math.sin(i / k * PI / 2)), z1 - b * (1 - math.cos(i / k * PI / 2))) for i in range(k, -1, -1)]
    bm = bmesh.new(); C = [[bm.verts.new((x, y, z)) for x, y in t(q)] for q, z in lapis]; n = len(C[0])
    if bawah: bm.faces.new(C[0])
    bm.faces.new(C[-1])
    for u, v in zip(C, C[1:]):
        for i in range(n): bm.faces.new((u[i], u[(i + 1) % n], v[(i + 1) % n], v[i]))
    return jadi(bm, mat, mtx)
def balok(w, d, h, x, y, z, b, mat, seg=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Diagonal((w, d, h, 1)))
    if b: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg or (2 if D else 1), profile=.5, affect="EDGES")
    return jadi(bm, mat)
def loft(cincin, mat, mtx, jari):
    """cincin = daftar loop [(x,y,z)]; UV manual, sambungan tiap seperempat supaya atlas padat."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); V = [[bm.verts.new(p) for p in c] for c in cincin]; n = len(V[0]); v = 0
    for i in range(len(V) - 1):
        dv = max((Vector(cincin[i][0]) - Vector(cincin[i + 1][0])).length, 1e-4)
        for j in range(n):
            k = (j + 1) % n; f = bm.faces.new((V[i][j], V[i][k], V[i + 1][k], V[i + 1][j])); q = j * 4 // n; s = 2 * PI * jari / n
            for lp, (a, b) in zip(f.loops, ((j, v), (j + 1, v), (j + 1, v + dv), (j, v + dv))): lp[uv].uv = (a * s, b + q * 10)
        v += dv
    return jadi(bm, mat, mtx, True)
def putar(profil, mat, mtx, n=None):
    n = n or (72 if D else 28)
    return loft([[(r * math.cos(i / n * 2 * PI), r * math.sin(i / n * 2 * PI), z) for i in range(n)] for r, z in profil], mat, mtx, max(p[0] for p in profil))
def gerigi(r, z0, z1, n, dalam, mat, mtx, isi=.55):
    e = min(.006, (z1 - z0) / 4); s = 2 * PI / n
    def loop(z, tinggi): return [((r + (tinggi if h else 0)) * math.cos(i * s + a * s), (r + (tinggi if h else 0)) * math.sin(i * s + a * s), z) for i in range(n) for a, h in ((0, 0), (.1, 1), (isi, 1), (isi + .1, 0))]
    return loft([loop(z0, 0), loop(z0 + e, dalam), loop(z1 - e, dalam), loop(z1, 0)], mat, mtx, r)
def tutup(r, z, mat, mtx, cembung=0, n=None):
    n = n or (48 if D else 24); bm = bmesh.new(); k = (6 if D else 3) if cembung else 1
    pusat = bm.verts.new((0, 0, z + cembung)); lama = None
    for i in range(1, k + 1):
        t = i / k; c = [bm.verts.new((r * t * math.cos(j / n * 2 * PI), r * t * math.sin(j / n * 2 * PI), z + cembung * (1 - t * t))) for j in range(n)]
        for j in range(n):
            bm.faces.new((pusat, c[j], c[(j + 1) % n]) if lama is None else (lama[j], c[j], c[(j + 1) % n], lama[(j + 1) % n]))
        lama = c
    return jadi(bm, mat, mtx)
tulisan = []
def teks(isi, ukuran, mtx):
    if not D: return
    c = bpy.data.curves.new("t", "FONT"); c.body = isi; c.size = ukuran; c.align_x = "CENTER"; c.align_y = "CENTER"; c.resolution_u = 2
    o = bpy.data.objects.new("t", c); col.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.transform(mtx); tulisan.append(me)
T = Matrix.Translation
def R(a, s): return Matrix.Rotation(math.radians(a), 4, s)
DEPAN = lambda x, y, z: T((x, y, z)) @ R(90, "X")          # z lokal -> -y (ke depan)
BELAKANG = lambda x, y, z: T((x, y, z)) @ R(180, "Z") @ R(90, "X")
ATAS = lambda x, y, z: T((x, y, z))

def bidang(t): return lambda b: t
def batang(a, b, r, mat, r2=None, n=None):
    """Pipa bertutup dari titik a ke b."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; r2 = r2 or r; e = min(.004, r * .25)
    A = T(a) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4(); n = n or (24 if D else 10)
    putar([(r - e, 0), (r, e), (r2, L - e), (r2 - e, L)], mat, A, n)
    tutup(r2 - e + .0002, L, mat, A, n=n); tutup(r - e + .0002, 0, mat, A @ R(180, "X"), n=n)

# ---------- UV, gabung ----------
bpy.context.view_layer.update()
def aktif(os_):
    bpy.ops.object.select_all(action="DESELECT")
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def gabung():
    aktif(potongan); bpy.ops.object.join(); o = bpy.context.object; o.name = f"{JENIS}_{LOD}"; return o
def gpu():
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
        try: pr.compute_device_type = t; pr.refresh_devices()
        except Exception: continue
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            sc.cycles.device = "GPU"; return
def polos(w, terang=0):
    m = bpy.data.materials.new("p"); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*w, 1); p.inputs["Roughness"].default_value = 1
    if terang: p.inputs["Emission Color"].default_value = (*w, 1); p.inputs["Emission Strength"].default_value = terang
    return m
def kamera(lebar=None):
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); col.objects.link(cam); sc.camera = cam
    if lebar: cam.data.type = "ORTHO"; cam.data.ortho_scale = lebar
    return cam
def dunia(w, k):
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes["Background"]; b.inputs[0].default_value = (*w, 1); b.inputs[1].default_value = k
M_SILUET = .14
def siluet(o):
    """Topeng depan 512x512; tepi M_SILUET disisakan untuk pendar."""
    o.data.materials.clear(); o.data.materials.append(polos((1, 1, 1), 1)); bpy.context.view_layer.update()
    v = np.array([o.matrix_world @ x.co for x in o.data.vertices]); a, b = v.min(0), v.max(0); L, H = b[0] - a[0], b[2] - a[2]; S = max(L, H) + 2 * M_SILUET
    cam = kamera(S); cam.location = ((a[0] + b[0]) / 2, -5, a[2] - M_SILUET + S / 2); cam.rotation_euler = (PI / 2, 0, 0)
    sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"; sc.cycles.samples = 32; sc.render.resolution_x = sc.render.resolution_y = 512
    sc.render.filepath = os.path.join(HASIL, f"siluet_{JENIS}.png"); bpy.ops.render.render(write_still=True); print("SILUET", JENIS, round(float(L), 3), round(float(H), 3), round(float(S), 3))
def cahaya():
    dunia((1, 1, 1), .55); ld = bpy.data.lights.new("m", "SUN"); ld.energy = 2.2; ld.angle = .5; lo = bpy.data.objects.new("m", ld); lo.rotation_euler = (-Vector((-2.4, -5, 4.6))).to_track_quat("-Z", "Y").to_euler(); col.objects.link(lo)
def panggang_bidang(o, nama, w, h, spp=192):
    """Terang permukaan (tanpa warna) sebagai array abu-abu."""
    im = bpy.data.images.new(nama, w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; n = o.data.materials[0].node_tree.nodes; t = n.new("ShaderNodeTexImage"); t.image = im; n.active = t
    sc.cycles.samples = spp; aktif([o]); bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=0, use_clear=True)
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); n.remove(t); return px.reshape(h, w, 4)[..., 0]
def persegi(nama, titik):
    """Empat titik: kiri-bawah, kanan-bawah, kanan-atas, kiri-atas (UV 0..1)."""
    me = bpy.data.meshes.new(nama); me.from_pydata(titik, [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="UVMap")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    q = bpy.data.objects.new(nama, me); col.objects.link(q); me.materials.append(polos((.8, .8, .8))); return q
def bayangan(o):
    """Bayangan barang di alas dan dinding rak: 1 - (terang dengan barang / tanpa barang)."""
    o.rotation_euler[2] = POSE; bpy.context.view_layer.update(); v = np.array([o.matrix_world @ x.co for x in o.data.vertices]); o.location = (-(v[:, 0].min() + v[:, 0].max()) / 2, -.02, 0)
    f = persegi("alas", [(-1, -.475, 0), (1, -.475, 0), (1, .475, 0), (-1, .475, 0)]); w = persegi("dinding", [(-1, .475, 0), (1, .475, 0), (1, .475, 1.4), (-1, .475, 1.4)]); cahaya()
    h = {}
    for k in (0, 1):
        o.hide_render = not k
        for q in (f, w): h[q.name, k] = panggang_bidang(q, q.name, 128, 128)
    np.save(os.path.join(HASIL, f"bayangan_{JENIS}.npy"), np.stack([1 - np.clip(h[n, 1] / np.maximum(h[n, 0], 1e-4), 0, 1) for n in ("alas", "dinding")]))
def lihat(o):
    sc.view_settings.view_transform = "Standard"; dunia((.55, .57, .58), .7)
    for pos, e, uk in (((-2, -2.5, 3), 90, 2), ((2.5, -1, 2), 35, 1), ((0, 3, 2.5), 80, 2)):
        ld = bpy.data.lights.new("a", "AREA"); ld.energy = e; ld.size = uk; lo = bpy.data.objects.new("a", ld); lo.location = pos; lo.rotation_euler = (Vector((0, 0, .3)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); col.objects.link(lo)
    cam = kamera(); cam.data.lens = 70; sc.render.resolution_x = sc.render.resolution_y = 560; sc.cycles.samples = 24; sc.cycles.use_denoising = True; c = o.dimensions.z / 2
    for i, pos in enumerate(((-1.7, -2.6, 1.5), (1.5, 2.8, 1.4))):
        cam.location = pos; cam.rotation_euler = (Vector((0, 0, c)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = os.path.join(HASIL, f"lihat-{JENIS}-{i}.png"); bpy.ops.render.render(write_still=True)

def selesai(pasca=None):
    """UV, panggang tekstur, ekspor. pasca = pose akhir yang diterapkan setelah tekstur dipanggang."""
    gpu()
    if LOD == "siluet":
        o = gabung(); o.data.transform(R(-90 if JENIS == "lensa" else 0, "Z")); siluet(o); return
    rapi = [o for o in potongan if not o["uv"]]
    for o in rapi: o.data.uv_layers.new(name="UVMap")
    aktif(rapi); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0); bpy.ops.object.mode_set(mode="OBJECT")
    o = gabung()
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=.003 if D else .006, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")
    u = o.data.uv_layers[0]; a = np.empty(len(u.data) * 2, np.float32); u.data.foreach_get("uv", a); a *= .98; u.data.foreach_set("uv", a)
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(38))
    w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True; bpy.ops.object.modifier_apply(modifier="w")

    # ---------- panggang ----------
    gambar = {}
    for apa in ("warna", "orm", "normal"):
        im = bpy.data.images.new(f"{JENIS}_{LOD}_{apa}", TEKS, TEKS, float_buffer=False); im.colorspace_settings.name = "sRGB" if apa == "warna" else "Non-Color"; gambar[apa] = im
        for m, pilih in B.values():
            pilih(None if apa == "normal" else apa); n = m.node_tree.nodes; t = n.get("BAKE") or n.new("ShaderNodeTexImage"); t.name = "BAKE"; t.image = im; n.active = t; t.select = True
        sc.cycles.samples = {"warna": 8, "orm": 48, "normal": 16}[apa]
        aktif([o]); bpy.ops.object.bake(type="NORMAL" if apa == "normal" else "EMIT", margin=6, use_clear=True)
        px = np.empty(TEKS * TEKS * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(TEKS, TEKS, 4)
        s = int(TEKS * .986); px[:, s:] = {"warna": (.86, .86, .84, 1), "orm": (1, .55, 0, 1), "normal": (.5, .5, 1, 1)}[apa]; px[..., 3] = 1
        im.pixels.foreach_set(px.ravel()); im.update(); im.filepath_raw = os.path.join(HASIL, im.name + ".png"); im.file_format = "PNG"; im.save()

    # ---------- material akhir, tulisan, ekspor ----------
    f = bpy.data.materials.new(JENIS); f.use_nodes = True; n, l = f.node_tree.nodes, f.node_tree.links; p = n["Principled BSDF"]
    def tx(k): t = n.new("ShaderNodeTexImage"); t.image = gambar[k]; return t
    l.new(tx("warna").outputs[0], p.inputs["Base Color"]); s = n.new("ShaderNodeSeparateColor"); l.new(tx("orm").outputs[0], s.inputs[0]); l.new(s.outputs[1], p.inputs["Roughness"]); l.new(s.outputs[2], p.inputs["Metallic"])
    q = n.new("ShaderNodeNormalMap"); l.new(tx("normal").outputs[0], q.inputs["Color"]); l.new(q.outputs[0], p.inputs["Normal"])
    o.data.materials.clear(); o.data.materials.append(f)
    if tulisan:
        ts = []
        for me in tulisan:
            me.materials.clear(); me.materials.append(f); uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap"); uv.name = "UVMap"
            for i, d in enumerate(uv.data): d.uv = (.993 + (i % 2) * .001, .5 + (i % 3) * .001)
            x = bpy.data.objects.new("t", me); col.objects.link(x); ts.append(x)
        aktif([o] + ts); bpy.ops.object.join()
    if pasca: o.data.transform(pasca); o.data.transform(T((0, 0, -min(v.co.z for v in o.data.vertices))))
    o.data.calc_loop_triangles(); print("SEGITIGA", LOD, len(o.data.loop_triangles), "UKURAN", tuple(round(v, 3) for v in o.dimensions))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HASIL, f"{JENIS}_{LOD}.blend"))
    aktif([o]); bpy.ops.export_scene.gltf(filepath=os.path.join(HASIL, f"{JENIS}_{LOD}.glb"), use_selection=True, export_format="GLB", export_image_format="WEBP", export_image_quality=78, export_animations=False)

    if D:
        lihat(o)
    else:
        bayangan(o)
