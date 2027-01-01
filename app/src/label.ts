import type { JenisUnit, Status, Unit } from "./aturan";
import { khusus } from "./data";
import { rp, tgl } from "./format";

export const namaJenis: Record<JenisUnit, string> = { bodi: "Bodi", lensa: "Lensa", tripod: "Tripod", lampu: "Lampu" };
export const diLuar = (s: Status) => s.kode === "disewa" || s.kode === "telat";

export function label(u: Unit, s: Status): [string, string] {
  switch (s.kode) {
    case "tersedia": return khusus ? [u.nama, `${rp(u.tarif)}/hari`] : [rp(u.tarif), "per hari"];
    case "dipesan": return [`Dipesan ${s.booking.penyewa}`, `ambil ${tgl(s.booking.ambil)}`];
    case "disewa": return [`Disewa ${s.booking.penyewa}`, `kembali ${tgl(s.booking.kembali)}`];
    case "telat": return [`Telat ${s.hari} hari`, `${s.booking.penyewa}, ${rp(s.denda)}`];
  }
}
