// Yang dilihat pemilik rental: apa yang harus dikerjakan hari ini, uang yang akan masuk, dan barang yang menganggur.
import { hitungBiaya, selisihHari, statusUnit, tambahHari, type Booking, type Unit } from "./aturan";

/** Barang dari penyewa dan tanggal yang sama ditangani sekaligus. */
export type Kelompok = { penyewa: string; unitIds: string[]; ambil: string; kembali: string; denda: number };

function kelompokkan(units: Unit[], semua: Booking[], hariIni: string) {
  const k = new Map<string, Kelompok>();
  for (const b of semua) {
    const unit = units.find((u) => u.id === b.unitId);
    if (!unit) continue; // tempat ini kosong di demo klien
    const kunci = [b.penyewa, b.ambil, b.kembali].join("|");
    const x = k.get(kunci) ?? { penyewa: b.penyewa, unitIds: [], ambil: b.ambil, kembali: b.kembali, denda: 0 };
    x.unitIds.push(unit.id);
    x.denda += unit.tarif * Math.max(0, selisihHari(b.kembali, hariIni));
    k.set(kunci, x);
  }
  return [...k.values()];
}

export function tugas(units: Unit[], semua: Booking[], hariIni: string) {
  const k = kelompokkan(units, semua.filter((b) => !b.dikembalikan), hariIni);
  const besok = tambahHari(hariIni, 1);
  return {
    telat: k.filter((x) => x.kembali < hariIni).sort((a, b) => a.kembali.localeCompare(b.kembali)),
    kembali: k.filter((x) => x.kembali === hariIni),
    ambil: k.filter((x) => x.ambil === hariIni),
    besok: k.filter((x) => x.ambil === besok),
  };
}

/** Sewa yang mulai diambil dari hari ini sampai akhir deret tanggal, ditambah denda yang masih berjalan. */
export function uang(units: Unit[], semua: Booking[], hariIni: string, akhir: string) {
  let sewa = 0, dp = 0, denda = 0;
  for (const u of units) {
    for (const b of semua) {
      if (b.unitId !== u.id || b.ambil < hariIni || b.ambil > akhir) continue;
      const biaya = hitungBiaya(u.tarif, b.ambil, b.kembali);
      sewa += biaya.total;
      dp += biaya.dp;
    }
    const s = statusUnit(u, semua, hariIni, hariIni);
    if (s.kode === "telat") denda += s.denda;
  }
  return { sewa, dp, sisa: sewa - dp, denda };
}

/** Barang dengan hari tanpa penyewa terbanyak. Kalau sama, yang tarifnya lebih mahal dulu karena ruginya lebih besar. */
export function menganggur(units: Unit[], semua: Booking[], hariIni: string, akhir: string) {
  const hari = Array.from({ length: selisihHari(hariIni, akhir) + 1 }, (_, i) => tambahHari(hariIni, i));
  return units
    .filter((u) => statusUnit(u, semua, hariIni, hariIni).kode !== "telat")
    .map((unit) => ({ unit, dari: hari.length, kosong: hari.filter((t) => statusUnit(unit, semua, t, hariIni).kode !== "disewa").length }))
    .filter((x) => x.kosong > 0)
    .sort((a, b) => b.kosong - a.kosong || b.unit.tarif - a.unit.tarif);
}
