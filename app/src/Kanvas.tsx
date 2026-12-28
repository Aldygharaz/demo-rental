import { createRoot, extend, type RootState } from "@react-three/fiber";
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BoxGeometry, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PlaneGeometry, SphereGeometry,
} from "three";

// Pengganti <Canvas> bawaan, yang ikut membawa seluruh isi three.js. Hanya bagian yang dipakai didaftarkan.
extend({ BoxGeometry, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry });

type Props = {
  children: ReactNode; className?: string; style?: CSSProperties; bayangan?: boolean; onHilang?: () => void;
  kamera: { fov: number; near?: number; far?: number; position?: [number, number, number] };
};
export function Kanvas({ children, className, style, bayangan = false, onHilang, kamera }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const akar = useRef<ReturnType<typeof createRoot> | null>(null);
  const isi = useRef(children);
  isi.current = children;
  const awal = useRef({ kamera, bayangan, onHilang });
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    const el = wadah.current!, { kamera, bayangan, onHilang } = awal.current;
    const kanvas = document.createElement("canvas"); // baru tiap pemasangan: konteks WebGL lama tidak bisa dipakai ulang
    el.append(kanvas);
    const root = createRoot(kanvas);
    let keadaan: RootState | null = null, tutup = false;
    const ukuran = () => ({ width: el.clientWidth, height: el.clientHeight, top: 0, left: 0 });
    void (async () => {
      await root.configure({
        gl: { antialias: true, alpha: true, toneMapping: NeutralToneMapping }, shadows: bayangan ? { type: PCFShadowMap } : false,
        camera: kamera, frameloop: "demand", dpr: [1, 2], size: ukuran(), onCreated: (s) => { keadaan = s; },
      });
      if (tutup) return;
      akar.current = root;
      root.render(isi.current);
      setSiap(true);
    })();
    const ro = new ResizeObserver(() => { const u = ukuran(); if (u.width) keadaan?.setSize(u.width, u.height); });
    ro.observe(el);
    if (onHilang) kanvas.addEventListener("webglcontextlost", () => { if (!tutup) onHilang(); });
    return () => {
      tutup = true;
      akar.current = null;
      ro.disconnect();
      root.unmount();
      kanvas.remove();
    };
  }, []);
  useLayoutEffect(() => { if (siap) akar.current?.render(children); });
  return <div ref={wadah} className={className} style={style} aria-hidden />;
}
