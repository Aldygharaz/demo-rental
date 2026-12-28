import { tambahHari, type Booking, type JenisUnit, type Unit } from "./aturan";

const jenis: [JenisUnit, string, number, number][] = [
  ["bodi", "Bodi", 250_000, 4],
  ["lensa", "Lensa", 150_000, 4],
  ["lampu", "Lampu", 100_000, 2],
  ["tripod", "Tripod", 50_000, 2],
];

export const units: Unit[] = jenis
  .flatMap(([j, nama, tarif, jumlah]) =>
    Array.from({ length: jumlah }, (_, i) => ({
      id: `${j.toUpperCase()}-0${i + 1}`,
      nama: `${nama} ${i + 1}`,
      jenis: j,
      tarif,
    })),
  )
  .map((u, i) => ({ ...u, slot: i + 1 }));

// [unit, penyewa, ambil, kembali], dalam hari dari hari ini. Semua nama fiktif.
const contoh: [string, string, number, number][] = [
  ["LENSA-02", "Bima", -5, -2],
  ["BODI-02", "Raka", -1, 2],
  ["TRIPOD-01", "Raka", -1, 2],
  ["LENSA-03", "Dewi", 0, 3],
  ["LAMPU-02", "Nadia", -2, 5],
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
