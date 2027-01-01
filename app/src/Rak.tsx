import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, type InstancedMesh, Matrix4, NoBlending, type PerspectiveCamera } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Status } from "./aturan";
import { Pantulan } from "./Barang";
import { units } from "./data";
import { Kanvas } from "./Kanvas";
import { gambar } from "./model";
import { DALAM, FOV, jarakKamera, LEBAR, NAIK, susun, type Susunan, TIANG } from "./susunan";
import { Unit3D } from "./Unit3D";

function Kamera({ w, h }: { w: number; h: number }) {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    const c = camera as PerspectiveCamera, t = susun(w, h).tinggi / 2;
    c.aspect = w / h;
    c.position.set(0, t + NAIK, jarakKamera(w, h));
    c.lookAt(0, t, 0);
    c.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, w, h]);
  return null;
}

/** Tiang dan papan baja, digabung menjadi satu geometri. */
function baja(s: Susunan) {
  const b: BufferGeometry[] = [];
  const kotak = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string) => {
    const g = new BoxGeometry(w, h, d).translate(x, y, z), c = new Color(warna);
    g.setAttribute("color", new Float32BufferAttribute(Array.from({ length: 24 }, () => [c.r, c.g, c.b]).flat(), 3));
    b.push(g);
  };
  for (const k of [-1, 1]) {
    kotak(TIANG, s.tinggi + 0.06, 0.02, (k * (LEBAR - TIANG)) / 2, s.tinggi / 2, DALAM / 2 - 0.01, "#8b9397");
    kotak(0.02, s.tinggi + 0.06, DALAM, (k * LEBAR) / 2, s.tinggi / 2, 0, "#8b9397");
  }
  for (const i of [0, 3, 6, 9]) kotak(LEBAR - 0.06, 0.02, 0.02, 0, s.slot(i).y - 0.01, DALAM / 2 - 0.01, "#b9bfc2");
  return mergeGeometries(b)!;
}
/** Dinding dan alas dengan cahaya yang dipanggang di Blender. */
function dinding(s: Susunan) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const X = LEBAR / 2 - 0.02, Z = DALAM / 2;
  const bidang = (p: number[][], petak: number) => {
    const n = pos.length / 3, v0 = 1 - (petak + 1) / 4 + 0.006, v1 = 1 - petak / 4 - 0.006;
    pos.push(...p.flat());
    uv.push(0, v0, 1, v0, 1, v1, 0, v1);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  [0, 3, 6, 9].forEach((i, baris) => {
    const { y, ruang } = s.slot(i), t = y + ruang + (baris ? s.rel : 0), p = baris ? 2 : 0;
    bidang([[-X, y, -Z], [X, y, -Z], [X, t, -Z], [-X, t, -Z]], p);
    bidang([[-X, y, Z - 0.02], [X, y, Z - 0.02], [X, y, -Z], [-X, y, -Z]], p + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3)).setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g.setIndex(idx);
}
/** Lubang bening di tempat kartu: kartunya HTML di bawah kanvas, jadi barang bisa terbang di depannya. */
function lubangKartu(s: Susunan) {
  return mergeGeometries([0, 3, 6, 9].map((i) => {
    const { y } = s.slot(i), h = s.rel - 0.02;
    return new BoxGeometry(LEBAR - TIANG * 2, h, 0.001).translate(0, y - 0.02 - h / 2, DALAM / 2);
  }))!;
}
/** Lubang di tiang siku berlubang. */
function Lubang({ tinggi }: { tinggi: number }) {
  const ref = useRef<InstancedMesh>(null);
  const n = Math.floor((tinggi - 0.1) / 0.13);
  useLayoutEffect(() => {
    const m = new Matrix4();
    for (let i = 0; i < n * 2; i++)
      ref.current!.setMatrixAt(i, m.setPosition(((i % 2 ? 1 : -1) * (LEBAR - TIANG)) / 2, 0.1 + Math.floor(i / 2) * 0.13, DALAM / 2 + 0.002));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [n]);
  return (
    <instancedMesh key={n} ref={ref} args={[undefined, undefined, n * 2]}>
      <planeGeometry args={[0.034, 0.07]} />
      <meshBasicMaterial color="#2b2e31" />
    </instancedMesh>
  );
}

/** Menandai frame pertama, dan menurunkan resolusi kalau HP tidak kuat menjaga 45 fps. */
function Pemantau({ siap }: { siap: () => void }) {
  const setDpr = useThree((t) => t.setDpr);
  const k = useRef({ pertama: true, n: 0, total: 0 });
  useFrame(({ gl }, delta) => {
    const c = k.current;
    if (c.pertama) {
      c.pertama = false;
      requestAnimationFrame(siap);
    }
    if (delta > 0.1) return; // jeda antargerakan, bukan frame lambat
    c.total += delta;
    if (++c.n < 24) return;
    const dpr = gl.getPixelRatio();
    if (c.total / c.n > 1 / 45 && dpr > 1) setDpr(Math.max(1, dpr - 0.5));
    c.n = c.total = 0;
  });
  return null;
}

type Props = { w: number; h: number; status: Status[]; terbang: string[]; onSiap: () => void; onHilang: () => void };
export default function Rak({ w, h, status, terbang, onSiap, onHilang }: Props) {
  const s = useMemo(() => susun(w, h), [w, h]);
  const g = useMemo(() => ({ baja: baja(s), dinding: dinding(s), kartu: lubangKartu(s) }), [s]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  const [tampil, setTampil] = useState(false);
  const [pendar, setPendar] = useState(false);
  useEffect(() => {
    // Gambar diam memudar dulu, baru siluet berpendar. Dimatikan saat memotret gambar diam (model3d/potret.mjs).
    if (!tampil || "__potret" in window) return;
    const t = setTimeout(() => setPendar(true), 320);
    return () => clearTimeout(t);
  }, [tampil]);
  return (
    <Kanvas className="kanvas" style={{ opacity: tampil ? 1 : 0 }} kamera={{ fov: FOV, near: 1, far: 60 }} onHilang={onHilang}>
      <Kamera w={w} h={h} />
      <Pemantau siap={() => { setTampil(true); onSiap(); }} />
      <Pantulan kuat={0.5} />
      <directionalLight position={[-3, 3, 8]} intensity={1.5} color="#fff6ea" />
      <mesh geometry={g.dinding}><meshBasicMaterial map={gambar.rak} toneMapped={false} /></mesh>
      <mesh geometry={g.baja}><meshStandardMaterial vertexColors roughness={0.5} metalness={0.25} /></mesh>
      <mesh geometry={g.kartu}><meshBasicMaterial color="#000" opacity={0} transparent={false} blending={NoBlending} toneMapped={false} /></mesh>
      <Lubang tinggi={s.tinggi} />
      {!("__kosong" in window) && units.map((u, i) => <Unit3D key={u.id} jenis={u.jenis} indeks={u.slot - 1} status={status[i]} s={s} pendar={pendar} terbang={terbang.indexOf(u.id)} rombongan={terbang.length} />)}
    </Kanvas>
  );
}
