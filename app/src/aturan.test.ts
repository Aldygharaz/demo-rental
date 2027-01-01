import { describe, expect, it } from "vitest";
import { bisaDitambah, cariPengganti, cekBooking, hitungBiaya, isoLokal, kosongMulai, statusUnit, tambahHari, type Booking } from "./aturan";
import { bookingContoh, units } from "./data";
import { buatToko } from "./toko";

const H = "2026-12-28";
const h = (n: number) => tambahHari(H, n);
const u = (id: string) => units.find((x) => x.id === id)!;
const contoh = bookingContoh(H);
const kode = (id: string, n: number, b: Booking[] = contoh) => statusUnit(u(id), b, h(n), H).kode;
const jumlah = (n: number) =>
  units.reduce<Record<string, number>>((a, x) => ((a[kode(x.id, n)] = (a[kode(x.id, n)] ?? 0) + 1), a), {});

describe("data contoh", () => {
  it("12 slot unik", () => expect(new Set(units.map((x) => x.slot)).size).toBe(12));
  it("hari ini 6 tersedia, 1 dipesan, 4 disewa, 1 telat", () =>
    expect(jumlah(0)).toEqual({ tersedia: 6, dipesan: 1, disewa: 4, telat: 1 }));
  it("sama dengan gambar 1 Jan dan 5 Jan", () => {
    expect(jumlah(4)).toEqual({ tersedia: 7, disewa: 4, telat: 1 });
    expect(jumlah(8)).toEqual({ tersedia: 9, disewa: 2, telat: 1 });
  });
});

describe("status", () => {
  it("terpakai dari ambil sampai kembali, termasuk keduanya", () =>
    expect([3, 4, 6, 7].map((n) => kode("BODI-01", n))).toEqual(["dipesan", "disewa", "disewa", "tersedia"]));
  it("dipesan hanya dalam 2 hari sebelum ambil", () =>
    expect([1, 2, 3].map((n) => kode("BODI-01", n))).toEqual(["tersedia", "dipesan", "dipesan"]));
  it("telat tetap merah di semua tanggal dengan denda sampai hari ini", () => {
    for (let n = 0; n <= 14; n++)
      expect(statusUnit(u("LENSA-02"), contoh, h(n), H)).toMatchObject({ kode: "telat", hari: 2, denda: 300_000 });
  });
  it("belum telat pada hari kembali", () => {
    const b = [{ id: "x", unitId: "BODI-01", penyewa: "A", ambil: h(-2), kembali: H }];
    expect(kode("BODI-01", 0, b)).toBe("disewa");
  });
  it("tersedia lagi setelah dikembalikan", () =>
    expect(kode("LENSA-02", 0, contoh.map((b) => ({ ...b, dikembalikan: H })))).toBe("tersedia"));
});

describe("biaya", () => {
  it("contoh PRD: 5 sampai 7 Januari", () =>
    expect(hitungBiaya(250_000, "2027-01-05", "2027-01-07")).toEqual({ hari: 2, total: 500_000, dp: 250_000 }));
});

describe("cek booking", () => {
  const cek = (id: string, a: number, k: number) => cekBooking(u(id), contoh, h(a), h(k), H)?.alasan ?? null;
  it("menolak tanggal terbalik, sama, atau lampau", () =>
    expect([cek("BODI-03", 3, 2), cek("BODI-03", 3, 3), cek("BODI-03", -1, 2)]).toEqual(["tanggal", "tanggal", "tanggal"]));
  it("menolak semua bentuk tumpang tindih dengan 4 sampai 6", () => {
    for (const [a, k] of [[2, 4], [6, 8], [3, 9], [5, 6], [4, 6]] as const) expect(cek("BODI-01", a, k)).toBe("bentrok");
  });
  it("menerima sehari sebelum dan sehari sesudah", () =>
    expect([cek("BODI-01", 1, 3), cek("BODI-01", 7, 9)]).toEqual([null, null]));
  it("menolak unit telat di tanggal mana pun", () => expect(cek("LENSA-02", 12, 14)).toBe("telat"));
  it("menawarkan unit sejenis yang kosong", () => {
    expect(cariPengganti(u("BODI-01"), units, contoh, h(4), h(5), H)?.id).toBe("BODI-02");
    expect(cariPengganti(u("LAMPU-02"), units, contoh, h(4), h(11), H)).toBeUndefined();
  });
});

it("mencari hari kosong pertama", () => {
  const k = (id: string, n: number) => kosongMulai(u(id), contoh, h(n), h(14), H);
  expect([k("BODI-01", 0), k("BODI-02", 0), k("BODI-01", 3), k("LENSA-02", 0)]).toEqual([H, h(3), h(7), undefined]);
});

describe("toko", () => {
  it("booking sah memindahkan rak ke tanggal ambil", () => {
    const t = buatToko(H);
    expect(t.getState().book("BODI-01", h(8), h(10))).toBeNull();
    expect(t.getState()).toMatchObject({ tanggal: h(8), unitId: null, kabar: { total: 500_000, dp: 250_000 } });
    expect(kode("BODI-01", 8, t.getState().bookings)).toBe("disewa");
  });
  it("booking kedua di hari yang sama ditolak dan data tidak berubah", () => {
    const t = buatToko(H);
    t.getState().book("BODI-01", h(8), h(10));
    const sebelum = t.getState().bookings;
    expect(t.getState().book("BODI-01", h(10), h(11))?.alasan).toBe("bentrok");
    expect(t.getState().bookings).toBe(sebelum);
  });
  it("tandai kembali hanya saat melihat hari ini", () => {
    const t = buatToko(H);
    t.getState().lihat(h(1));
    expect(t.getState().tandaiKembali("LENSA-02")).toBe(false);
    t.getState().lihat(H);
    expect(t.getState().tandaiKembali("LENSA-02")).toBe(true);
    expect(kode("LENSA-02", 0, t.getState().bookings)).toBe("tersedia");
    expect(t.getState().book("LENSA-02", h(1), h(2))).toBeNull();
  });
  it("tandai kembali tidak menghapus booking yang belum diambil", () => {
    const t = buatToko(H);
    expect(t.getState().tandaiKembali("BODI-04")).toBe(false);
  });
  it("reset mengembalikan data awal", () => {
    const t = buatToko(H);
    t.getState().book("BODI-01", h(8), h(10));
    t.getState().reset();
    expect(t.getState()).toMatchObject({ bookings: contoh, tanggal: H, kabar: null, berubah: false });
  });
  it("mencoba semua kombinasi berulang kali tidak pernah menghasilkan jadwal bentrok", () => {
    const t = buatToko(H);
    for (const x of units)
      for (let lama = 1; lama <= 4; lama++)
        for (let a = 0; a + lama <= 14; a++) t.getState().book(x.id, h(a), h(a + lama));
    const semua = t.getState().bookings;
    expect(semua.length).toBeGreaterThan(contoh.length);
    for (const x of units) {
      const j = semua.filter((b) => b.unitId === x.id).sort((p, q) => p.ambil.localeCompare(q.ambil));
      for (let i = 1; i < j.length; i++) expect(j[i].ambil > j[i - 1].kembali).toBe(true);
    }
  });
});

it("hari ini memakai tanggal lokal", () => expect(isoLokal(new Date(2026, 11, 28, 0, 30))).toBe(H));

it("titik lecet tersimpan per unit, bisa dihapus, dan hilang saat reset", () => {
  const t = buatToko(H);
  t.getState().tandaiLecet("BODI-01", [0, 1, 2]);
  t.getState().tandaiLecet("BODI-01", [3, 4, 5]);
  t.getState().tandaiLecet("LENSA-01", [6, 7, 8]);
  t.getState().hapusLecet("BODI-01", 0);
  expect(t.getState().lecet).toEqual({ "BODI-01": [[3, 4, 5]], "LENSA-01": [[6, 7, 8]] });
  expect(t.getState().berubah).toBe(true);
  t.getState().reset();
  expect(t.getState().lecet).toEqual({});
});

it("pesan booking bertahan saat deret tanggal menyusul, hilang saat tanggal diganti", () => {
  const t = buatToko(H);
  t.getState().book("BODI-01", h(8), h(10));
  t.getState().lihat(h(8));
  expect(t.getState().kabar?.unitIds).toEqual(["BODI-01"]);
  t.getState().lihat(h(7));
  expect(t.getState().kabar).toBeNull();
});

describe("paket", () => {
  it("satu booking untuk beberapa barang, totalnya dijumlahkan", () => {
    const t = buatToko(H);
    expect(t.getState().book(["BODI-01", "LENSA-01", "TRIPOD-02"], h(8), h(10))).toBeNull();
    expect(t.getState().kabar).toMatchObject({ unitIds: ["BODI-01", "LENSA-01", "TRIPOD-02"], hari: 2, total: 900_000, dp: 450_000 });
    for (const id of ["BODI-01", "LENSA-01", "TRIPOD-02"]) expect(kode(id, 9, t.getState().bookings)).toBe("disewa");
    expect(new Set(t.getState().bookings.map((b) => b.id)).size).toBe(contoh.length + 3);
  });
  it("satu barang bentrok membatalkan semuanya", () => {
    const t = buatToko(H);
    expect(t.getState().book(["BODI-01", "LENSA-04"], h(8), h(10))?.alasan).toBe("bentrok");
    expect(t.getState().book(["BODI-01", "LENSA-02"], h(8), h(10))?.alasan).toBe("telat");
    expect(t.getState().book(["BODI-01", "TIDAK-ADA"], h(8), h(10))?.alasan).toBe("tanggal");
    expect(t.getState()).toMatchObject({ bookings: contoh, kabar: null, berubah: false });
  });
  it("barang yang disebut dua kali dihitung sekali", () => {
    const t = buatToko(H);
    t.getState().book(["BODI-01", "BODI-01"], h(8), h(10));
    expect(t.getState().kabar).toMatchObject({ total: 500_000 });
    expect(t.getState().bookings.length).toBe(contoh.length + 1);
  });
  it("hanya menawarkan yang kosong, satu dari tiap jenis di depan", () => {
    const d = bisaDitambah(u("BODI-01"), units, contoh, h(8), h(10), H);
    expect(d.slice(0, 3).map((x) => x.jenis)).toEqual(["lensa", "lampu", "tripod"]);
    expect(d.every((x) => !cekBooking(x, contoh, h(8), h(10), H) && x.id !== "BODI-01")).toBe(true);
    expect(d.map((x) => x.id)).not.toContain("LENSA-04");
  });
});
