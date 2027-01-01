// Demo atas nama klien. Semua isinya ada di belakang tanda # pada link, jadi tidak ada yang disimpan di server.
import type { JenisUnit } from "./aturan";

export type Barang = { jenis: JenisUnit; nama: string; tarif: number };
/** 12 tempat di rak, dari kiri atas. null berarti kosong. */
export type Klien = { nama: string; warna: string; barang: (Barang | null)[] };

export const TEMPAT = 12;
export const MAKS = { usaha: 28, nama: 28, tarif: 5_000_000 };
const isi = (jenis: JenisUnit, tarif: number, jumlah: number) =>
  Array.from({ length: jumlah }, (_, i): Barang => ({ jenis, nama: `${jenis.toUpperCase()}-0${i + 1}`, tarif }));
export const ASLI: Klien = {
  nama: "Demo Rental",
  warna: "#111214",
  barang: [...isi("bodi", 250_000, 4), ...isi("lensa", 150_000, 4), ...isi("lampu", 100_000, 2), ...isi("tripod", 50_000, 2)],
};

// Isi link: nama usaha, warna, lalu satu baris per tempat. Baris kosong = barang contoh, "-" = tempat kosong,
// selain itu huruf jenis + tarif basis 36 + spasi + nama. index.html membaca nama dan huruf jenisnya juga.
const HURUF: Record<JenisUnit, string> = { bodi: "b", lensa: "l", lampu: "m", tripod: "t" };
const JENIS = Object.fromEntries(Object.entries(HURUF).map(([j, h]) => [h, j])) as Record<string, JenisUnit>;
const rapi = (s: string, maks: number) => s.replace(/\s+/g, " ").trim().slice(0, maks).trim();

/** Bagian link sesudah #, misalnya "sinar-kamera.U2luYXI…". Nama di depan hanya supaya link enak dibaca. */
export function tulisLink(k: Klien) {
  const baris = k.barang.map((b, i) => {
    const a = ASLI.barang[i]!;
    if (!b) return "-";
    return b.jenis === a.jenis && b.nama === a.nama && b.tarif === a.tarif ? "" : `${HURUF[b.jenis]}${b.tarif.toString(36)} ${rapi(b.nama, MAKS.nama)}`;
  });
  const byte = new TextEncoder().encode([rapi(k.nama, MAKS.usaha), k.warna.slice(1), ...baris].join("\n"));
  const slug = k.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "demo";
  return `${slug}.${btoa(String.fromCharCode(...byte)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

/** null kalau tidak ada isi klien atau linknya terpotong. Isi link tidak dipercaya: semuanya dicek dan dipotong. */
export function bacaLink(hash: string): Klien | null {
  try {
    const sandi = hash.replace(/^#/, "").split(".")[1];
    if (!sandi) return null;
    const byte = Uint8Array.from(atob(sandi.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const [nama, warna, ...baris] = new TextDecoder("utf-8", { fatal: true }).decode(byte).split("\n");
    if (!rapi(nama, MAKS.usaha) || !/^[0-9a-f]{6}$/i.test(warna) || baris.length !== TEMPAT) return null;
    const barang = baris.map((b, i) => {
      if (!b) return ASLI.barang[i];
      if (b === "-") return null;
      const [, h, t, n] = /^([blmt])([0-9a-z]{1,6}) (.+)$/.exec(b)!;
      const tarif = parseInt(t, 36);
      if (!rapi(n, MAKS.nama) || tarif < 1 || tarif > MAKS.tarif) throw 0;
      return { jenis: JENIS[h], nama: rapi(n, MAKS.nama), tarif };
    });
    return barang.some(Boolean) ? { nama: rapi(nama, MAKS.usaha), warna: `#${warna}`, barang } : null;
  } catch {
    return null;
  }
}

/** Teks putih atau hitam di atas warna klien, mana yang lebih terbaca. Selalu di atas 4,5:1. */
export function teksDiAtas(warna: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(warna.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const terang = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (terang + 0.05) >= (terang + 0.05) / 0.05 ? "#ffffff" : "#000000";
}

function tebakJenis(n: string): JenisUnit {
  if (/tripod|monopod|gimbal|ronin|stand|slider|manfrotto/i.test(n)) return "tripod";
  if (/lampu|light|\bled\b|godox|aputure|amaran|nanlite|softbox|strobe|flash|speedlite/i.test(n)) return "lampu";
  if (/lens|\d\s?mm\b|\bf\/?\d(\.\d)?\b|sigma|tamron/i.test(n)) return "lensa";
  return "bodi";
}
const URUT: JenisUnit[] = ["bodi", "lensa", "lampu", "tripod"];

/** Daftar harga yang ditempel, satu barang per baris: "Sony A7 IV 350rb" atau "- Lensa 24-70mm: Rp200.000/hari". */
export function bacaDaftar(teks: string) {
  const barang: Barang[] = [], tanpaHarga: string[] = [];
  for (const baris of teks.split("\n").map((b) => b.trim()).filter(Boolean)) {
    const m = /^(.*?)(?:rp\.?\s*)?(\d[\d.,]*)\s*(rb|ribu|k|jt|juta)?\s*(?:[/@]|per\b)?\s*(?:hari|day|24\s*jam)?\W*$/i.exec(baris);
    const kali = !m?.[3] ? 1 : /^j/i.test(m[3]) ? 1_000_000 : 1000;
    const angka = !m ? 0 : kali > 1 && /^\d+[.,]\d{1,2}$/.test(m[2]) ? Number(m[2].replace(",", ".")) : Number(m[2].replace(/\D/g, ""));
    const tarif = Math.round(angka * kali);
    const nama = rapi((m?.[1] ?? "").replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, "").replace(/[\s\-–:=,|(@]+$/, ""), MAKS.nama);
    // Angka kecil biasanya bagian dari nama, seperti "Godox AD200" atau "f/2.8".
    if (!nama || tarif < 5000 || tarif > MAKS.tarif) tanpaHarga.push(baris);
    else barang.push({ jenis: tebakJenis(nama), nama, tarif });
  }
  barang.sort((a, b) => URUT.indexOf(a.jenis) - URUT.indexOf(b.jenis));
  return { barang: barang.slice(0, TEMPAT), lebih: Math.max(0, barang.length - TEMPAT), tanpaHarga };
}
