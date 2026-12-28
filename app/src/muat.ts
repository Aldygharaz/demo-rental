import { type BufferGeometry, type Mesh, type MeshStandardMaterial, TextureLoader } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type Model = { geo: BufferGeometry; bahan: MeshStandardMaterial };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Muat tekstur lewat <img>, bukan fetch: fetch ke blob: bisa diblokir aturan keamanan halaman.
loader.register((p) => {
  p.textureLoader = new TextureLoader(p.options.manager);
  return { name: "gambar" };
});

export async function bukaModel(uri: string): Promise<Model> {
  const isi = Uint8Array.from(atob(uri.slice(uri.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const { scene } = await loader.parseAsync(isi.buffer, "");
  let m: Mesh | undefined;
  scene.traverse((o) => { if ((o as Mesh).isMesh) m = o as Mesh; });
  const bahan = m!.material as MeshStandardMaterial;
  bahan.aoMap = bahan.roughnessMap; // bayangan celah ada di kanal merah tekstur yang sama
  for (const t of [bahan.map, bahan.normalMap, bahan.roughnessMap]) if (t) t.anisotropy = 4;
  return { geo: m!.geometry, bahan };
}
