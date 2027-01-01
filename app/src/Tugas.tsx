import { useEffect, useRef } from "react";
import { tambahHari } from "./aturan";
import { namaUnit, units } from "./data";
import { hariPanjang, rp, tgl } from "./format";
import { type Kelompok, menganggur, tugas, uang } from "./pemilik";
import { RENTANG, useToko } from "./toko";

const TAMPIL = 3;

export function Tugas({ tutup }: { tutup: () => void }) {
  const { hariIni, bookings, tandaiKembali, buka } = useToko();
  const akhir = tambahHari(hariIni, RENTANG);
  const t = tugas(units, bookings, hariIni), u = uang(units, bookings, hariIni, akhir);
  const kosong = menganggur(units, bookings, hariIni, akhir).slice(0, TAMPIL);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  const bagian = (judul: string, isi: Kelompok[], rinci: (k: Kelompok) => string, kelas = "") =>
    isi.length > 0 && (
      <section className={kelas}>
        <h3>{judul}</h3>
        {isi.map((k) => (
          <div key={k.penyewa + k.ambil} className="tugas">
            <div><b>{k.unitIds.map(namaUnit).join(", ")}</b><p>{rinci(k)}</p></div>
            {k.kembali <= hariIni && <button className="teks" aria-label={`Tandai kembali ${k.unitIds.map(namaUnit).join(", ")}`} onClick={() => tandaiKembali(k.unitIds)}>Tandai kembali</button>}
          </div>
        ))}
      </section>
    );

  return (
    <dialog ref={dialog} className="panel" aria-labelledby="judul-tugas" onClose={tutup} onClick={(e) => e.target === e.currentTarget && tutup()}>
      <div className="isi pemilik">
        <header>
          <div>
            <h2 id="judul-tugas" tabIndex={-1} autoFocus>Tugas hari ini</h2>
            <p>{hariPanjang(hariIni)}, {tgl(hariIni)}</p>
          </div>
          <button className="ikon" onClick={tutup} aria-label="Tutup">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </header>

        {bagian("Telat", t.telat, (k) => `${k.penyewa}, sejak ${tgl(k.kembali)}, denda ${rp(k.denda)}`, "gawat")}
        {bagian("Kembali hari ini", t.kembali, (k) => k.penyewa)}
        {bagian("Diambil hari ini", t.ambil, (k) => `${k.penyewa}, sampai ${tgl(k.kembali)}`)}
        {!t.telat.length && !t.kembali.length && !t.ambil.length && <p className="beres">Semua beres untuk hari ini.</p>}
        {bagian("Siapkan untuk besok", t.besok, (k) => `${k.penyewa}, sampai ${tgl(k.kembali)}`)}

        <section>
          <h3>Uang sampai {tgl(akhir)}</h3>
          <dl>
            <div className="besar"><dt>Nilai sewa</dt><dd>{rp(u.sewa)}</dd></div>
            <div><dt>DP 50%</dt><dd>{rp(u.dp)}</dd></div>
            <div><dt>Sisa saat diambil</dt><dd>{rp(u.sisa)}</dd></div>
            {u.denda > 0 && <div><dt>Denda telat</dt><dd className="salah">{rp(u.denda)}</dd></div>}
          </dl>
        </section>

        {kosong.length > 0 && (
          <section>
            <h3>Paling banyak kosong</h3>
            {kosong.map((x) => (
              <button key={x.unit.id} data-kosong={x.unit.id} className="tugas" onClick={() => { tutup(); buka(x.unit.id); }}>
                <b>{x.unit.nama}</b><span>{x.kosong} dari {x.dari} hari</span>
              </button>
            ))}
          </section>
        )}
      </div>
    </dialog>
  );
}
