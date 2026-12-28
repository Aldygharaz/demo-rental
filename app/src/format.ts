const f = (o: Intl.DateTimeFormatOptions) => {
  const d = new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" });
  return (iso: string) => d.format(new Date(iso));
};
export const tgl = f({ day: "numeric", month: "short" });
export const hariPendek = f({ weekday: "short" });
export const hariPanjang = f({ weekday: "long" });
export const angka = (iso: string) => Number(iso.slice(8));
export const rp = (n: number) => "Rp" + n.toLocaleString("id-ID");
/** "5 sampai 7 Jan" atau "30 Des sampai 2 Jan" */
export const rentang = (a: string, k: string) =>
  `${a.slice(0, 7) === k.slice(0, 7) ? angka(a) : tgl(a)} sampai ${tgl(k)}`;
