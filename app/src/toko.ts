import { create } from "zustand";
import { cekBooking, hitungBiaya, isoLokal, statusUnit, tambahHari, type Booking, type Penolakan } from "./aturan";
import { bookingContoh, units } from "./data";

export const RENTANG = 14;
export type Resi = { jenis: "booking"; unitId: string; ambil: string; kembali: string; hari: number; total: number; dp: number };

export type Kabar = Resi | { jenis: "kembali"; unitId: string };

/** Letak lecet dalam koordinat model, jadi titiknya ikut berputar bersama barang. */
export type Titik = [number, number, number];

type Toko = {
  hariIni: string;
  tanggal: string;
  bookings: Booking[];
  unitId: string | null;
  kabar: Kabar | null;
  berubah: boolean;
  lecet: Record<string, Titik[]>;
  lihat: (tanggal: string) => void;
  buka: (unitId: string) => void;
  tutup: () => void;
  tutupKabar: () => void;
  tandaiKembali: (unitId: string) => boolean;
  tandaiLecet: (unitId: string, titik: Titik) => void;
  hapusLecet: (unitId: string, ke: number) => void;
  reset: () => void;
  book: (unitId: string, ambil: string, kembali: string) => Penolakan | null;
};

export const buatToko = (hariIni: string) =>
  create<Toko>((set, get) => ({
    hariIni,
    tanggal: hariIni,
    bookings: bookingContoh(hariIni),
    unitId: null,
    kabar: null,
    berubah: false,
    lecet: {},
    lihat: (tanggal) => {
      // Deret tanggal yang menyusul setelah Booking melapor tanggal yang sama; pesannya jangan ikut hilang.
      if (tanggal === get().tanggal) return;
      if (tanggal >= hariIni && tanggal <= tambahHari(hariIni, RENTANG)) set({ tanggal, kabar: null });
    },
    buka: (unitId) => set({ unitId, kabar: null }),
    tutup: () => set({ unitId: null }),
    tutupKabar: () => set({ kabar: null }),
    // Hanya saat rak menampilkan hari ini (PRD bagian 6).
    tandaiKembali: (unitId) => {
      const { bookings, tanggal } = get();
      const unit = units.find((u) => u.id === unitId);
      if (!unit || tanggal !== hariIni) return false;
      const s = statusUnit(unit, bookings, hariIni, hariIni);
      if (s.kode !== "disewa" && s.kode !== "telat") return false;
      set({
        bookings: bookings.map((b) => (b.id === s.booking.id ? { ...b, dikembalikan: hariIni } : b)),
        unitId: null,
        kabar: { jenis: "kembali", unitId },
        berubah: true,
      });
      return true;
    },
    tandaiLecet: (unitId, titik) => set(({ lecet }) => ({ lecet: { ...lecet, [unitId]: [...(lecet[unitId] ?? []), titik] }, berubah: true })),
    hapusLecet: (unitId, ke) => set(({ lecet }) => ({ lecet: { ...lecet, [unitId]: (lecet[unitId] ?? []).filter((_, i) => i !== ke) } })),
    reset: () => set({ lecet: {}, tanggal: hariIni, bookings: bookingContoh(hariIni), unitId: null, kabar: null, berubah: false }),
    // Satu-satunya jalan membuat booking, jadi pengecekan bentrok tidak bisa dilewati tampilan mana pun.
    book: (unitId, ambil, kembali) => {
      const unit = units.find((u) => u.id === unitId);
      if (!unit) return { alasan: "tanggal" };
      const { bookings } = get();
      const tolak = cekBooking(unit, bookings, ambil, kembali, hariIni);
      if (tolak) return tolak;
      set({
        bookings: [...bookings, { id: `baru-${bookings.length + 1}`, unitId, penyewa: "Anda", ambil, kembali }],
        tanggal: ambil,
        unitId: null,
        berubah: true,
        kabar: { jenis: "booking", unitId, ambil, kembali, ...hitungBiaya(unit.tarif, ambil, kembali) },
      });
      return null;
    },
  }));

export const useToko = buatToko(isoLokal(new Date()));
