// Satu sumber ukuran untuk adegan 3D dan label HTML di atasnya.
export const LEBAR = 3.7;
export const DALAM = 0.95;
export const TIANG = 0.13;
const LABEL_PX = 46;
const BARIS = [0.94, 0.94, 0.97, 1.15]; // baris tripod lebih tinggi

export function susun(w: number, h: number) {
  const tinggi = LEBAR * Math.min(h / w, 1.5);
  const rel = Math.min((LABEL_PX * LEBAR) / w, (tinggi / 4) * 0.46);
  const kolom = (LEBAR - TIANG * 2) / 3;
  const slot = (i: number) => {
    const b = Math.floor(i / 3);
    const bawah = tinggi - (BARIS.slice(0, b + 1).reduce((a, x) => a + x) * tinggi) / 4;
    return { x: ((i % 3) - 1) * kolom, y: bawah + rel, ruang: (BARIS[b] * tinggi) / 4 - rel };
  };
  return { tinggi, rel, kolom, slot };
}

/** Kamera menghadap tengah rak dari sedikit di atas. Dipakai adegan 3D dan label HTML. */
export const FOV = 18;
export const NAIK = 1.5;
export function jarakKamera(w: number, h: number) {
  const t = Math.tan((FOV * Math.PI) / 360);
  return Math.max(susun(w, h).tinggi / 2 / t, (LEBAR / 2 / t) * (h / w)) * 1.02 + DALAM / 2;
}

/** Kotak tiap slot dalam piksel layar: ruang barang di atas, kartu label di bawah. */
export function kotakSlot(w: number, h: number) {
  const s = susun(w, h);
  const J = jarakKamera(w, h);
  const n = Math.hypot(J, NAIK);
  const t = Math.tan((FOV * Math.PI) / 360);
  // Proyeksi perspektif yang sama dengan three.js, ditulis langsung supaya label tidak menunggu kode 3D.
  const px = (x: number, y: number) => {
    const dy = y - s.tinggi / 2 - NAIK;
    const dz = DALAM / 2 - J;
    const maju = (-dy * NAIK - dz * J) / n;
    const naik = (dy * J - dz * NAIK) / n;
    return [((x / (maju * t * (w / h)) + 1) / 2) * w, ((1 - naik / (maju * t)) / 2) * h] as const;
  };
  return Array.from({ length: 12 }, (_, i) => {
    const { x, y, ruang } = s.slot(i);
    const [kiri, atas] = px(x - s.kolom / 2, y + ruang);
    const [kanan, bawah] = px(x + s.kolom / 2, y - s.rel);
    const [, rel] = px(x, y);
    return { left: kiri, top: atas, width: kanan - kiri, height: bawah - atas, label: bawah - rel };
  });
}
export type Susunan = ReturnType<typeof susun>;
