import type { Status, Unit } from "./aturan";
import { diLuar, label, namaJenis } from "./label";
import { rp } from "./format";
import { useToko } from "./toko";

const kembali = (s: Status) => (s.kode === "telat" ? "" : s.kode === "disewa" ? s.booking.kembali : "z");

export function Daftar({ isi }: { isi: { unit: Unit; status: Status }[] }) {
  const buka = useToko((t) => t.buka);
  const bagian = [
    { judul: "Di luar", baris: isi.filter((x) => diLuar(x.status)).sort((a, b) => kembali(a.status).localeCompare(kembali(b.status))) },
    { judul: "Di rak", baris: isi.filter((x) => !diLuar(x.status)) },
  ];
  return (
    <div className="daftar">
      {bagian.map(({ judul, baris }) => baris.length > 0 && (
        <section key={judul}>
          <h2>{judul}</h2>
          {baris.map(({ unit, status }) => {
            const [a, b] = status.kode === "tersedia" ? [rp(unit.tarif), "per hari"] : label(unit, status);
            return (
              <button key={unit.id} data-baris={unit.id} className={status.kode} onClick={() => buka(unit.id)}>
                <i /><span><b>{unit.nama}</b><small>{namaJenis[unit.jenis]}</small></span>
                <span className="kanan"><b>{a}</b><small>{b}</small></span>
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
