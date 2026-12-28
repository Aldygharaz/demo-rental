import { useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BackSide, type InstancedMesh, type Mesh, Object3D, Raycaster, Vector2, Vector3 } from "three";
import type { Unit } from "./aturan";
import { Pantulan } from "./Barang";
import { Kanvas } from "./Kanvas";
import { muatDetail, POSE, ringan } from "./model";
import { type Titik, useToko } from "./toko";

/** Meja putar berskala derajat, seperti di gambar panel unit. */
function Meja() {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new Object3D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const p = i % 6 ? 0.05 : 0.1;
      o.position.set(Math.sin(a) * (0.83 - p / 2), 0.002, Math.cos(a) * (0.83 - p / 2));
      o.rotation.y = a;
      o.scale.set(1, 1, p);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh position-y={-0.05} receiveShadow>
        <cylinderGeometry args={[0.86, 0.86, 0.1, 96]} />
        <meshStandardMaterial color="#83898c" roughness={0.5} metalness={0.2} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, 72]}>
        <boxGeometry args={[0.01, 0.004, 1]} />
        <meshBasicMaterial color="#2b2e31" />
      </instancedMesh>
    </>
  );
}
function Arah() {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    camera.lookAt(0, 0.2, 0);
    invalidate();
  }, [camera, invalidate]);
  return null;
}

/** Titik lecet di permukaan barang. Ketuk barang untuk menandai, ketuk titiknya untuk menghapus. */
function Lecet({ unitId, titik, barang, ketuk, skala }: { unitId: string; titik: Titik[]; barang: RefObject<Mesh | null>; ketuk: RefObject<((x: number, y: number) => void) | null>; skala: number }) {
  const { camera, size } = useThree();
  const { tandaiLecet, hapusLecet } = useToko();
  useEffect(() => {
    ketuk.current = (x, y) => {
      const m = barang.current!, sinar = new Raycaster();
      sinar.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
      const kena = sinar.intersectObject(m, false)[0];
      let dekat = -1, jarak = JARI_HAPUS;
      titik.forEach((t, i) => {
        const p = m.localToWorld(new Vector3(...t));
        if (kena && p.distanceTo(camera.position) > kena.distance + 0.12) return; // ada di sisi belakang
        p.project(camera);
        const d = Math.hypot(((p.x + 1) / 2) * size.width - x, ((1 - p.y) / 2) * size.height - y);
        if (d < jarak) [dekat, jarak] = [i, d];
      });
      if (dekat >= 0) hapusLecet(unitId, dekat);
      else if (kena) tandaiLecet(unitId, m.worldToLocal(kena.point.clone()).toArray());
    };
    return () => { ketuk.current = null; };
  });
  return titik.map((t) => (
    <group key={t.join()} position={t} scale={0.024 / skala}>
      <mesh><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      {/* Cincin gelap lalu putih, supaya tidak dikira kilau lensa dan tetap terlihat di barang gelap maupun terang. */}
      <mesh scale={1.6}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#111214" side={BackSide} toneMapped={false} /></mesh>
      <mesh scale={2.1}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffffff" side={BackSide} toneMapped={false} /></mesh>
    </group>
  ));
}

const JARI_HAPUS = 16; // piksel
const KOSONG: Titik[] = [];
export default function Putaran({ unit }: { unit: Unit }) {
  const { jenis } = unit;
  const titik = useToko((t) => t.lecet[unit.id]) ?? KOSONG;
  const barang = useRef<Mesh>(null);
  const ketuk = useRef<((x: number, y: number) => void) | null>(null);
  const [sudut, setSudut] = useState(-0.55);
  const awal = useRef<[number, number] | null>(null);
  const geser = useRef(false);
  // Model rak tampil dulu, diganti model rinci begitu selesai dimuat.
  const [b, setB] = useState(ringan[jenis]);
  useEffect(() => {
    let batal = false;
    setB(ringan[jenis]);
    muatDetail(jenis).then((d) => { if (!batal) setB(d); }, () => {});
    return () => { batal = true; };
  }, [jenis]);
  const skala = Math.min(0.92 / ringan[jenis].tinggi, 1.26 / ringan[jenis].lebar);
  return (
    <div
      className="putaran" role="slider" tabIndex={0} aria-label="Putar barang" aria-valuemin={0} aria-valuemax={360}
      aria-valuenow={Math.round((((sudut * 180) / Math.PI) % 360) + 360) % 360}
      onKeyDown={(e) => {
        const d = { ArrowLeft: -0.26, ArrowRight: 0.26 }[e.key];
        if (d) { e.preventDefault(); setSudut(sudut + d); }
      }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); awal.current = [e.clientX, sudut]; geser.current = false; }}
      onPointerMove={(e) => {
        if (!awal.current) return;
        const d = e.clientX - awal.current[0];
        if (Math.abs(d) > 6) geser.current = true;
        if (geser.current) setSudut(awal.current[1] + d * 0.012);
      }}
      onPointerUp={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (awal.current && !geser.current) ketuk.current?.(e.clientX - r.left, e.clientY - r.top);
        awal.current = null;
      }} onPointerCancel={() => (awal.current = null)}
    >
      <Kanvas className="penuh" bayangan kamera={{ fov: 14, position: [0, 1.7, 6.4] }}>
        <Arah />
        <Pantulan kuat={1.15} />
        <directionalLight position={[-3, 5, 4]} intensity={2.4} color="#fff6ea" castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0006} />
        <group rotation-y={sudut}>
          <Meja />
          <mesh ref={barang} geometry={b.geo} material={b.bahan} scale={skala} rotation-y={POSE[jenis]} castShadow>
            <Lecet unitId={unit.id} titik={titik} barang={barang} ketuk={ketuk} skala={skala} />
          </mesh>
        </group>
      </Kanvas>
      <small aria-live="polite">{titik.length ? `${titik.length} titik lecet, ketuk titik untuk menghapus` : "Geser untuk memutar, ketuk untuk menandai lecet"}</small>
    </div>
  );
}
