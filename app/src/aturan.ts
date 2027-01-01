// Aturan booking dari PRD bagian 4 dan 6. Tanggal selalu ISO "YYYY-MM-DD",
// jadi bisa dibandingkan langsung sebagai teks.
export type JenisUnit = "bodi" | "lensa" | "tripod" | "lampu";
export type Unit = { id: string; nama: string; jenis: JenisUnit; tarif: number; slot: number };
export type Booking = {
  id: string;
  unitId: string;
  penyewa: string;
  ambil: string;
  kembali: string;
  dikembalikan?: string;
};
export type Status =
  | { kode: "tersedia" }
  | { kode: "dipesan"; booking: Booking }
  | { kode: "disewa"; booking: Booking }
  | { kode: "telat"; booking: Booking; hari: number; denda: number };

const HARI = 86_400_000;
export const tambahHari = (iso: string, n: number) =>
  new Date(Date.parse(iso) + n * HARI).toISOString().slice(0, 10);
export const selisihHari = (dari: string, ke: string) =>
  Math.round((Date.parse(ke) - Date.parse(dari)) / HARI);
/** Tanggal lokal pengunjung, bukan UTC. */
export const isoLokal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const aktif = (unit: Unit, semua: Booking[]) =>
  semua.filter((b) => b.unitId === unit.id && !b.dikembalikan);

const bookingTelat = (unit: Unit, semua: Booking[], hariIni: string) =>
  aktif(unit, semua).find((b) => b.kembali < hariIni);

export function statusUnit(unit: Unit, semua: Booking[], tanggal: string, hariIni: string): Status {
  // Telat dan dendanya dihitung sampai hari ini, juga saat melihat tanggal lain.
  const telat = bookingTelat(unit, semua, hariIni);
  if (telat) {
    const hari = selisihHari(telat.kembali, hariIni);
    return { kode: "telat", booking: telat, hari, denda: unit.tarif * hari };
  }
  const milik = aktif(unit, semua);
  const jalan = milik.find((b) => b.ambil <= tanggal && tanggal <= b.kembali);
  if (jalan) return { kode: "disewa", booking: jalan };
  const batas = tambahHari(tanggal, 2);
  const nanti = milik
    .filter((b) => b.ambil > tanggal && b.ambil <= batas)
    .sort((a, b) => a.ambil.localeCompare(b.ambil))[0];
  return nanti ? { kode: "dipesan", booking: nanti } : { kode: "tersedia" };
}

export function hitungBiaya(tarif: number, ambil: string, kembali: string) {
  const hari = selisihHari(ambil, kembali);
  const total = tarif * hari;
  return { hari, total, dp: Math.round(total / 2) };
}

export type Penolakan =
  | { alasan: "tanggal" }
  | { alasan: "telat"; booking: Booking }
  | { alasan: "bentrok"; booking: Booking };

/** null berarti boleh dibooking. */
export function cekBooking(
  unit: Unit, semua: Booking[], ambil: string, kembali: string, hariIni: string,
): Penolakan | null {
  if (!(ambil >= hariIni && kembali > ambil)) return { alasan: "tanggal" };
  const telat = bookingTelat(unit, semua, hariIni);
  if (telat) return { alasan: "telat", booking: telat };
  const bentrok = aktif(unit, semua).find((b) => ambil <= b.kembali && b.ambil <= kembali);
  return bentrok ? { alasan: "bentrok", booking: bentrok } : null;
}

export const cariPengganti = (
  unit: Unit, units: Unit[], semua: Booking[], ambil: string, kembali: string, hariIni: string,
) =>
  units.find(
    (u) => u.id !== unit.id && u.jenis === unit.jenis && !cekBooking(u, semua, ambil, kembali, hariIni),
  );

/** Barang lain yang kosong di tanggal itu. Satu dari tiap jenis lain di depan, supaya paket lengkap cukup beberapa ketukan. */
export function bisaDitambah(unit: Unit, units: Unit[], semua: Booking[], ambil: string, kembali: string, hariIni: string) {
  const kosong = units.filter((u) => u.id !== unit.id && !cekBooking(u, semua, ambil, kembali, hariIni));
  const depan = kosong.filter((u, i) => u.jenis !== unit.jenis && kosong.findIndex((x) => x.jenis === u.jenis) === i);
  return [...depan, ...kosong.filter((u) => !depan.includes(u) && u.jenis !== unit.jenis), ...kosong.filter((u) => u.jenis === unit.jenis)];
}

/** Hari pertama unit bisa diambil, minimal untuk sewa 1 hari. */
export function kosongMulai(unit: Unit, semua: Booking[], dari: string, sampai: string, hariIni: string) {
  for (let t = dari; t < sampai; t = tambahHari(t, 1))
    if (!cekBooking(unit, semua, t, tambahHari(t, 1), hariIni)) return t;
}
