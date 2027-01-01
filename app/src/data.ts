import { tambahHari, type Booking, type Unit } from "./aturan";
import { ASLI, bacaLink } from "./klien";

const dariLink = typeof location === "undefined" ? null : bacaLink(location.hash);
/** Demo atas nama klien, atau demo biasa. */
export const khusus = !!dariLink;
export const klien = dariLink ?? ASLI;
/** Jenis barang di tiap tempat sama dengan demo biasa, jadi gambar diamnya masih cocok. */
export const susunanAsli = klien.barang.every((b, i) => b?.jenis === ASLI.barang[i]!.jenis);

// id mengikuti tempatnya di rak, supaya jadwal contoh berlaku untuk barang klien juga.
export const units: Unit[] = klien.barang.flatMap((b, i) => (b ? [{ ...b, id: ASLI.barang[i]!.nama, slot: i + 1 }] : []));
export const namaUnit = (id: string) => units.find((u) => u.id === id)?.nama ?? id;

// [unit, penyewa, ambil, kembali], dalam hari dari hari ini. Semua nama fiktif.
const contoh: [string, string, number, number][] = [
  ["LENSA-02", "Bima", -5, -2],
  ["BODI-02", "Raka", -1, 2],
  ["TRIPOD-01", "Raka", -1, 2],
  ["LENSA-03", "Dewi", 0, 3],
  ["LAMPU-02", "Nadia", -2, 0],
  ["LAMPU-02", "Putri", 3, 5],
  ["BODI-04", "Sari", 1, 3],
  ["BODI-01", "Galih", 4, 6],
  ["LENSA-01", "Galih", 4, 6],
  ["TRIPOD-02", "Galih", 4, 6],
  ["BODI-03", "Tio", 7, 9],
  ["LENSA-04", "Tio", 7, 9],
  ["LAMPU-01", "Maya", 11, 12],
];

export const bookingContoh = (hariIni: string): Booking[] =>
  contoh.map(([unitId, penyewa, a, k], i) => ({
    id: `contoh-${i + 1}`,
    unitId,
    penyewa,
    ambil: tambahHari(hariIni, a),
    kembali: tambahHari(hariIni, k),
  }));
