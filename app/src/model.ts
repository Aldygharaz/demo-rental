import { Box3, type Texture, TextureLoader, Matrix4, SRGBColorSpace } from "three";
import bayanganUri from "./aset/bayangan.webp?inline";
import rakUri from "./aset/rak.webp?inline";
import siluetUri from "./aset/siluet.webp?inline";
import type { JenisUnit } from "./aturan";
import { bukaModel, type Model } from "./muat";

export const JENIS: JenisUnit[] = ["bodi", "lensa", "lampu", "tripod"]; // urutan petak di siluet.webp dan bayangan.webp
/** Arah hadap di rak. Sama dengan POSE di model3d/alat.py, karena bayangannya dipanggang dari sana. */
export const POSE: Record<JenisUnit, number> = { bodi: 0, lensa: -0.8, lampu: 0, tripod: 0 };
/** Arah saat memipih menjadi siluet. */
export const POSE_SILUET: Record<JenisUnit, number> = { bodi: 0, lensa: -Math.PI / 2, lampu: 0.35, tripod: 0 };
/** Lebar, tinggi, dan sisi petak tiap siluet: keluaran "SILUET" dari model3d/buat.sh. */
export const SILUET: Record<JenisUnit, { lebar: number; tinggi: number; petak: number }> = {
  bodi: { lebar: 0.93, tinggi: 0.678, petak: 1.21 },
  lensa: { lebar: 0.8, tinggi: 0.574, petak: 1.08 },
  lampu: { lebar: 0.618, tinggi: 0.856, petak: 1.136 },
  tripod: { lebar: 0.737, tinggi: 0.987, petak: 1.267 },
};
export const TEPI_SILUET = 0.14;

export type Bentuk = Model & { lebar: number; tinggi: number; tengah: number };
function ukur(m: Model, jenis: JenisUnit): Bentuk {
  const putar = new Matrix4().makeRotationY(POSE[jenis]);
  const { min, max } = new Box3().setFromBufferAttribute(m.geo.clone().applyMatrix4(putar).attributes.position as never);
  return { ...m, lebar: max.x - min.x, tinggi: max.y - min.y, tengah: (min.x + max.x) / 2 };
}

export const ringan = {} as Record<JenisUnit, Bentuk>;
export const gambar = {} as { siluet: Texture; bayangan: Texture; rak: Texture };

const berkasRingan = { bodi: () => import("./aset/bodi_ringan.glb?inline"), lensa: () => import("./aset/lensa_ringan.glb?inline"), lampu: () => import("./aset/lampu_ringan.glb?inline"), tripod: () => import("./aset/tripod_ringan.glb?inline") };
const berkasDetail = { bodi: () => import("./aset/bodi_detail.glb?inline"), lensa: () => import("./aset/lensa_detail.glb?inline"), lampu: () => import("./aset/lampu_detail.glb?inline"), tripod: () => import("./aset/tripod_detail.glb?inline") };

let janji: Promise<void> | null = null;
/** Model rak dan gambar pendukungnya. Aman dipanggil berkali-kali. */
export const siapkan = () => (janji ??= (async () => {
  const t = new TextureLoader();
  const [s, b, r] = await Promise.all([siluetUri, bayanganUri, rakUri].map((u) => t.loadAsync(u)));
  r.colorSpace = SRGBColorSpace;
  Object.assign(gambar, { siluet: s, bayangan: b, rak: r });
  await Promise.all(JENIS.map(async (j) => { ringan[j] = ukur(await bukaModel((await berkasRingan[j]()).default), j); }));
})());

const detail = new Map<JenisUnit, Promise<Bentuk>>();
/** Model rinci untuk putaran, baru dimuat saat barang diketuk. */
export function muatDetail(j: JenisUnit) {
  if (!detail.has(j)) detail.set(j, berkasDetail[j]().then(async (m) => ukur(await bukaModel(m.default), j)));
  return detail.get(j)!;
}
