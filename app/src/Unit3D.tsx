import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Color, Float32BufferAttribute, type Group, MathUtils, MeshBasicMaterial, ShaderMaterial } from "three";
import type { JenisUnit, Status } from "./aturan";
import { diLuar } from "./label";
import { gambar, JENIS, POSE, POSE_SILUET, ringan, SILUET, TEPI_SILUET } from "./model";
import { DALAM, LEBAR, TIANG, type Susunan } from "./susunan";

const { lerp, smoothstep, clamp } = MathUtils;
const DINDING = -DALAM / 2;
const PIPIH = 0.32; // detik, barang menjadi siluet atau sebaliknya
export const TERBANG = { jeda: 0.2, lama: 1.5, sela: 0.12 }; // detik
const tenang = matchMedia("(prefers-reduced-motion: reduce)");

/** Bidang bayangan di alas dan dinding, dipotong supaya tidak keluar dari tingkat raknya. */
function bidangBayangan(jenis: JenisUnit, x: number, skala: number, tinggi: number) {
  const kolom = JENIS.indexOf(jenis);
  const batas = LEBAR / 2 - TIANG;
  const a = Math.max(-skala, -batas - x), b = Math.min(skala, batas - x), t = Math.min(1.4 * skala, tinggi);
  const u = (p: number) => (kolom + clamp((p / skala + 1) / 2, 0.01, 0.99)) / 4;
  const v = 0.5 + clamp(t / (1.4 * skala), 0, 0.99) / 2;
  const pos = [a, 0.003, DALAM / 2, b, 0.003, DALAM / 2, b, 0.003, DINDING, a, 0.003, DINDING, a, 0, DINDING + 0.004, b, 0, DINDING + 0.004, b, t, DINDING + 0.004, a, t, DINDING + 0.004];
  const uv = [u(a), 0.005, u(b), 0.005, u(b), 0.495, u(a), 0.495, u(a), 0.505, u(b), 0.505, u(b), v, u(a), v];
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3)).setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
}
const bahanSiluet = (jenis: JenisUnit) => {
  const i = JENIS.indexOf(jenis);
  return new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { peta: { value: gambar.siluet }, petak: { value: [(i % 2) / 2, i < 2 ? 0.5 : 0] }, warna: { value: new Color() }, nyala: { value: 0 }, pendar: { value: 0 } },
    vertexShader: "uniform vec2 petak; varying vec2 p; void main(){ p = uv * .5 + petak; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D peta; uniform vec3 warna; uniform float nyala, pendar; varying vec2 p;
      void main(){ vec4 t = texture2D(peta, p); float b = smoothstep(.35, .65, t.r);
      gl_FragColor = vec4(warna, max(b, t.g * .5 * pendar) * nyala);
      #include <colorspace_fragment>
      }`,
  });
};

type Props = { jenis: JenisUnit; indeks: number; status: Status; s: Susunan; pendar: boolean; /** Urutan dalam paket yang terbang, -1 kalau diam. */ terbang: number; rombongan: number };
export function Unit3D({ jenis, indeks, status, s, pendar, terbang: ke, rombongan }: Props) {
  const invalidate = useThree((t) => t.invalidate);
  const b = ringan[jenis], sl = SILUET[jenis];
  const { x, y, ruang } = s.slot(indeks);
  const luar = diLuar(status), terbang = ke >= 0;
  // Satu paket berjajar di depan rak, makin banyak makin kecil dan rapat.
  const jajar = rombongan > 1 ? (ke - (rombongan - 1) / 2) * Math.min(0.95, 2.6 / (rombongan - 1)) : 0;
  const besar = rombongan > 1 ? Math.max(0.65, 1.25 - rombongan * 0.12) : 1.35;
  const skala = Math.min((ruang * 0.9) / b.tinggi, (s.kolom * 0.86) / b.lebar, 1.12);
  const skalaS = Math.min(((ruang - 0.14) * 0.9) / sl.tinggi, (s.kolom * 0.86) / sl.lebar, 1.12) * 0.96;

  const grup = useRef<Group>(null), poros = useRef<Group>(null);
  const siluet = useMemo(() => bahanSiluet(jenis), [jenis]);
  const gelap = useMemo(() => new MeshBasicMaterial({ color: "#0b0d10", alphaMap: gambar.bayangan, transparent: true, depthWrite: false, toneMapped: false }), []);
  const alas = useMemo(() => bidangBayangan(jenis, x, skala, ruang), [jenis, x, skala, ruang]);
  useEffect(() => () => { siluet.dispose(); gelap.dispose(); }, [siluet, gelap]);
  useEffect(() => () => alas.dispose(), [alas]);

  // ada: 1 = di rak, 0 = sudah menjadi siluet. Disimpan di ref karena berubah tiap frame.
  const g = useRef({ ada: luar ? 0 : 1, nyala: luar ? 1 : 0, pendar: 0, mulai: -1 });
  useEffect(() => { g.current.mulai = -1; }, [terbang]);
  useEffect(() => invalidate());

  useFrame(({ clock }, delta) => {
    const k = g.current, dt = tenang.matches ? 1 : Math.min(delta, 0.04), G = grup.current!, P = poros.current!;
    const maju = (kini: number, tuju: number, lama: number) => (kini < tuju ? Math.min(tuju, kini + dt / lama) : Math.max(tuju, kini - dt / lama));
    k.nyala = maju(k.nyala, luar ? 1 : 0, 0.24);
    k.pendar = maju(k.pendar, pendar ? 1 : 0, 0.6);
    let bayang: number;
    if (terbang && !tenang.matches) {
      if (k.mulai < 0) k.mulai = clock.elapsedTime;
      const p = clamp((clock.elapsedTime - k.mulai - TERBANG.jeda - ke * TERBANG.sela) / TERBANG.lama, 0, 1);
      const a = 1 - (1 - clamp(p / 0.5, 0, 1)) ** 3, z = clamp((p - 0.62) / 0.38, 0, 1) ** 3;
      // Maju ke tengah rak, berhenti sebentar, lalu dibawa pergi ke arah pengunjung.
      G.position.set(lerp(x, jajar, a) + z * 1.6, lerp(y, s.tinggi / 2 - 0.2, a) + Math.sin(a * Math.PI) * 0.15 - z * (s.tinggi / 2 + 2), lerp(0.02, 2.6, a) + z * 3);
      G.scale.setScalar(skala * lerp(1, besar, a));
      G.rotation.set(a * 0.16, a * 0.55, a * -0.2);
      P.rotation.y = POSE[jenis];
      G.visible = p < 1;
      k.ada = 0;
      bayang = 1 - clamp(p / 0.2, 0, 1);
    } else {
      k.ada = maju(k.ada, luar ? 0 : 1, PIPIH);
      const e = smoothstep(k.ada, 0, 1);
      G.position.set(x, lerp(y + 0.03, y, e), lerp(DINDING + 0.012, 0.02, e));
      const xy = lerp(skalaS, skala, e);
      G.scale.set(xy, xy, Math.max(0.01, skala * e));
      G.rotation.set(0, 0, 0);
      P.rotation.y = lerp(POSE_SILUET[jenis], POSE[jenis], e);
      G.visible = k.ada > 0;
      bayang = e;
    }
    gelap.opacity = bayang * 0.8;
    siluet.uniforms.nyala.value = k.nyala;
    siluet.uniforms.pendar.value = k.pendar;
    siluet.uniforms.warna.value.set(status.kode === "telat" ? "#c2241a" : luar ? "#ffbe14" : siluet.uniforms.warna.value);
    if (terbang || k.ada !== (luar ? 0 : 1) || k.nyala !== (luar ? 1 : 0) || k.pendar !== (pendar ? 1 : 0)) invalidate();
  });

  return (
    <>
      <mesh position={[x, y, 0]} geometry={alas} material={gelap} renderOrder={1} />
      <mesh position={[x, y + 0.03 + (sl.petak / 2 - TEPI_SILUET) * skalaS, DINDING + 0.03]} scale={sl.petak * skalaS} material={siluet} renderOrder={2}>
        <planeGeometry />
      </mesh>
      <group ref={grup}>
        <group ref={poros}>
          <mesh geometry={b.geo} material={b.bahan} />
        </group>
        {status.kode === "dipesan" && (
          <group position={[b.lebar / 2 - 0.08, b.tinggi * 0.5, 0.27]} rotation-z={0.12}>
            {[[0.2, 0.28, 0.01, -0.1], [0.012, 0.16, 0.008, 0.1]].map(([w, h, d, py]) => (
              <mesh key={w} position-y={py}><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#ffffff" roughness={0.7} /></mesh>
            ))}
          </group>
        )}
      </group>
    </>
  );
}
