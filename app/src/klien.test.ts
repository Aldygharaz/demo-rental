import { describe, expect, it } from "vitest";
import { ASLI, bacaDaftar, bacaLink, tulisLink, teksDiAtas, type Klien } from "./klien";

const contoh: Klien = {
  nama: "Sinar Kamera ☀", warna: "#0b6e4f",
  barang: ASLI.barang.map((b, i) => (i === 3 ? null : i === 4 ? { jenis: "tripod", nama: "Manfrotto 055", tarif: 75_500 } : b)),
};
const sandi = (t: string) => "#x." + btoa(t).replace(/=+$/, "");

describe("link klien", () => {
  it("isi yang ditulis terbaca sama", () => {
    expect(bacaLink("#" + tulisLink(contoh))).toEqual(contoh);
    expect(tulisLink(contoh)).toMatch(/^sinar-kamera\.[\w-]+$/);
  });
  it("link paling panjang tetap di bawah 700 huruf", () =>
    expect(tulisLink({ ...contoh, barang: ASLI.barang.map(() => ({ jenis: "bodi", nama: "x".repeat(28), tarif: 5_000_000 })) }).length).toBeLessThan(700));
  it("link kosong, terpotong, atau diubah kembali ke demo biasa", () => {
    const l = tulisLink(contoh);
    const isi = "\n".repeat(11);
    for (const x of ["", "#", "#abc", "#a.%%%", "#" + l.slice(0, -30), sandi("A\nmerah1\n" + isi), sandi("A\n111111\n"), sandi("A\n111111\nbzzzzzz Mahal" + isi), sandi("A\n111111\n" + Array(12).fill("-").join("\n"))])
      expect(bacaLink(x)).toBeNull();
    expect(bacaLink(sandi("A\n111111\n" + isi))).toEqual({ ...ASLI, nama: "A", warna: "#111111" });
  });
});

it("teks di atas warna apa pun terbaca", () => {
  expect([teksDiAtas("#111214"), teksDiAtas("#ffbe14"), teksDiAtas("#0874c9")]).toEqual(["#ffffff", "#000000", "#ffffff"]);
});

describe("tempel daftar harga", () => {
  it("membaca bentuk harga yang umum", () => {
    const r = bacaDaftar(`KAMERA
1. Sony A7 IV 350rb
- Canon R6 Mark II : Rp 400.000/hari
Lensa Sony 24-70mm f/2.8 = 200k per hari
Godox SL60 100.000,-
• Manfrotto 055 @50.000/24 jam
RED Komodo 1,2jt`);
    expect(r.barang).toEqual([
      { jenis: "bodi", nama: "Sony A7 IV", tarif: 350_000 },
      { jenis: "bodi", nama: "Canon R6 Mark II", tarif: 400_000 },
      { jenis: "bodi", nama: "RED Komodo", tarif: 1_200_000 },
      { jenis: "lensa", nama: "Lensa Sony 24-70mm f/2.8", tarif: 200_000 },
      { jenis: "lampu", nama: "Godox SL60", tarif: 100_000 },
      { jenis: "tripod", nama: "Manfrotto 055", tarif: 50_000 },
    ]);
    expect(r.tanpaHarga).toEqual(["KAMERA"]);
  });
  it("angka di nama bukan harga", () =>
    expect(bacaDaftar("Godox AD 200\nSigma 24-70mm f/2.8").tanpaHarga).toHaveLength(2));
  it("melaporkan barang yang tidak muat", () =>
    expect(bacaDaftar(Array(15).fill("Sony A7 300rb").join("\n"))).toMatchObject({ lebih: 3, barang: { length: 12 } }));
});
