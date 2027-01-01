import { describe, expect, it } from "vitest";
import { tambahHari } from "./aturan";
import { bookingContoh, units } from "./data";
import { menganggur, tugas, uang } from "./pemilik";
import { buatToko } from "./toko";

const H = "2026-12-28", h = (n: number) => tambahHari(H, n);
const contoh = bookingContoh(H);
const ringkas = (t: ReturnType<typeof tugas>) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.map((x) => `${x.penyewa}: ${x.unitIds}`)]));

it("data contoh punya satu tugas dari tiap macam", () =>
  expect(ringkas(tugas(units, contoh, H))).toEqual({ telat: ["Bima: LENSA-02"], kembali: ["Nadia: LAMPU-02"], ambil: ["Dewi: LENSA-03"], besok: ["Sari: BODI-04"] }));

it("barang satu penyewa digabung, dendanya dijumlahkan", () => {
  const t = tugas(units, bookingContoh(h(-4)), H);
  expect(t.telat.find((x) => x.penyewa === "Raka")).toMatchObject({ unitIds: ["BODI-02", "TRIPOD-01"], denda: 600_000 });
});

describe("uang", () => {
  it("menjumlahkan sewa yang mulai hari ini sampai hari ke-14", () => {
    // Dewi 3x150, Sari 2x250, Putri 2x100, Galih 2x(250+150+50), Tio 2x(250+150), Maya 1x100
    expect(uang(units, contoh, H, h(14))).toEqual({ sewa: 2_950_000, dp: 1_475_000, sisa: 1_475_000, denda: 300_000 });
  });
  it("naik setelah booking, dendanya hilang setelah ditandai kembali", () => {
    const t = buatToko(H);
    t.getState().tandaiKembali("LENSA-02");
    t.getState().book(["BODI-01", "TRIPOD-02"], h(8), h(10));
    expect(uang(units, t.getState().bookings, H, h(14))).toMatchObject({ sewa: 3_550_000, denda: 0 });
  });
});

it("menganggur: paling banyak hari kosong dulu, yang telat tidak ikut", () => {
  const m = menganggur(units, contoh, H, h(14));
  expect(m.slice(0, 3).map((x) => [x.unit.id, x.kosong, x.dari])).toEqual([["LAMPU-01", 13, 15], ["BODI-01", 12, 15], ["BODI-02", 12, 15]]);
  expect(m.some((x) => x.unit.id === "LENSA-02")).toBe(false);
});

it("satu paket ditandai kembali sekaligus", () => {
  const t = buatToko(H);
  expect(t.getState().tandaiKembali(["BODI-02", "TRIPOD-01"])).toBe(true);
  expect(t.getState().kabar).toEqual({ jenis: "kembali", unitIds: ["BODI-02", "TRIPOD-01"] });
  expect(t.getState().bookings.filter((b) => b.dikembalikan).length).toBe(2);
});
