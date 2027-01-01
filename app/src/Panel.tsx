import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { bisaDitambah, cariPengganti, cekBooking, hitungBiaya, kosongMulai, statusUnit, tambahHari, type Unit } from "./aturan";
import { units } from "./data";
import { angka, hariPendek, rentang, rp, tgl } from "./format";
import { namaJenis } from "./label";
import { Jaring } from "./Jaring";
import { RENTANG, useToko } from "./toko";

const Putaran = lazy(async () => {
  const [{ siapkan }, m] = await Promise.all([import("./model"), import("./Putaran")]);
  await siapkan();
  return m;
});

export function Panel({ unit, ada3d }: { unit: Unit; ada3d: boolean }) {
  const { hariIni, tanggal, bookings, tutup, buka, book, lihat, tandaiKembali } = useToko();
  const akhir = tambahHari(hariIni, RENTANG);
  // Kalau pengunjung sudah menggeser ke tanggal lain, itulah tanggal ambil yang ia maksud.
  const [ambil, setAmbil] = useState<string | null>(() =>
    tanggal > hariIni && kosongMulai(unit, bookings, tanggal, akhir, hariIni) === tanggal ? tanggal : null,
  );
  const [kembali, setKembali] = useState<string | null>(null);
  const [isi, setIsi] = useState<"ambil" | "kembali" | null>(ambil ? "kembali" : "ambil");
  const [tambahan, setTambahan] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  const hapus = () => {
    setAmbil(null);
    setKembali(null);
    setIsi("ambil");
  };
  const pilih = (t: string) => {
    // Ketuk tanggal yang sudah dipilih untuk membatalkannya.
    if (t === ambil) return hapus();
    if (t === kembali) {
      setKembali(null);
      return setIsi("kembali");
    }
    if (isi === "kembali" && ambil && t > ambil) {
      setKembali(t);
      return setIsi(null);
    }
    // Mengganti tanggal ambil saja, tanggal kembali tetap.
    if (isi === "ambil" && kembali && t < kembali) {
      setAmbil(t);
      return setIsi(null);
    }
    // Kedua tanggal sudah lengkap: ketukan berikutnya memulai pilihan baru.
    setAmbil(t);
    setKembali(null);
    setIsi("kembali");
  };

  const hari = Array.from({ length: RENTANG + 1 }, (_, i) => tambahHari(hariIni, i));
  const status = statusUnit(unit, bookings, tanggal, hariIni);
  const jadwal = bookings.filter((b) => b.unitId === unit.id && !b.dikembalikan);
  const tolak = ambil && kembali ? cekBooking(unit, bookings, ambil, kembali, hariIni) : null;
  const ganti = tolak && ambil && kembali ? cariPengganti(unit, units, bookings, ambil, kembali, hariIni) : undefined;
  const pilihan = ambil && kembali && !tolak ? bisaDitambah(unit, units, bookings, ambil, kembali, hariIni) : [];
  const paket = [unit, ...pilihan.filter((u) => tambahan.includes(u.id))];
  // Barang yang sudah dipilih tetapi tidak kosong di tanggal baru. Disebut, supaya totalnya tidak berubah diam-diam.
  const lepas = units.filter((u) => u.id !== unit.id && tambahan.includes(u.id) && !paket.includes(u));
  const biaya = ambil && kembali && !tolak ? hitungBiaya(paket.reduce((a, u) => a + u.tarif, 0), ambil, kembali) : null;
  const mulai = kosongMulai(unit, bookings, tanggal, akhir, hariIni);

  const tombolKembali = (kelas: string) =>
    tanggal === hariIni ? (
      <button className={kelas} onClick={() => tandaiKembali(unit.id)}>Tandai kembali</button>
    ) : (
      <button className={kelas} onClick={() => lihat(hariIni)}>Ke hari ini</button>
    );

  const putaran = ada3d && <Jaring><Suspense fallback={<div className="putaran" />}><Putaran unit={unit} /></Suspense></Jaring>;

  return (
    <dialog
      ref={dialog} className="panel" aria-labelledby="judul-unit" onClose={tutup}
      onClick={(e) => e.target === e.currentTarget && tutup()}
    >
      <div className={`isi${pilihan.length ? " lengkap" : ""}`}>
        <header>
          <div>
            <h2 id="judul-unit" tabIndex={-1} autoFocus>{unit.nama}</h2>
            <p>{namaJenis[unit.jenis]}, {rp(unit.tarif)} per hari</p>
          </div>
          <button className="ikon" onClick={tutup} aria-label="Tutup">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </header>

        {status.kode === "telat" ? (
          <>
            {putaran}
            <dl>
              <div><dt>Penyewa</dt><dd>{status.booking.penyewa}</dd></div>
              <div><dt>Seharusnya kembali</dt><dd>{tgl(status.booking.kembali)}</dd></div>
              <div><dt>Telat</dt><dd>{status.hari} hari</dd></div>
              <div><dt>Denda</dt><dd className="salah">{rp(status.denda)}</dd></div>
            </dl>
            <p className="bantu">{tanggal === hariIni ? "Bisa dibooking lagi setelah ditandai kembali." : "Tandai kembali hanya bisa di tanggal hari ini."}</p>
            <div className="bawah">{tombolKembali("utama")}</div>
          </>
        ) : (
          <>
            {status.kode === "disewa" && (
              <div className="status">
                <p><b>Disewa {status.booking.penyewa}</b>{mulai ? `, kosong mulai ${tgl(mulai)}` : ""}</p>
                {tanggal === hariIni && tombolKembali("teks")}
              </div>
            )}
            {putaran}
            <div className="kolom">
              <button aria-pressed={isi === "ambil"} onClick={() => setIsi("ambil")}>
                <small>Ambil</small><b>{ambil ? `${hariPendek(ambil)}, ${tgl(ambil)}` : "Pilih tanggal"}</b>
              </button>
              <button aria-pressed={isi === "kembali"} disabled={!ambil} onClick={() => setIsi("kembali")}>
                <small>Kembali</small><b>{kembali ? `${hariPendek(kembali)}, ${tgl(kembali)}` : "Pilih tanggal"}</b>
              </button>
            </div>

            <div className="kalender">
              {hari.slice(0, 7).map((t) => <small key={t}>{hariPendek(t)}</small>)}
              {hari.map((t) => {
                const b = jadwal.find((b) => b.ambil <= t && t <= b.kembali);
                const dipilih = !!ambil && t >= ambil && t <= (kembali ?? ambil);
                const [a, z] = dipilih ? [ambil, kembali ?? ambil] : b ? [b.ambil, b.kembali] : ["", ""];
                return (
                  <button
                    key={t} onClick={() => pilih(t)} aria-pressed={dipilih}
                    aria-label={`${hariPendek(t)} ${tgl(t)}${b ? `, disewa ${b.penyewa}` : ""}`}
                    className={[dipilih ? "pilih" : "", b ? "terisi" : "", t === a ? "awal" : "", t === z ? "akhir" : ""].join(" ")}
                  >
                    {angka(t)}
                  </button>
                );
              })}
            </div>
            <div className="ket">
              <div>{jadwal.map((b) => <p key={b.id}><i />Disewa {b.penyewa}, {rentang(b.ambil, b.kembali)}</p>)}</div>
              {ambil && <button className="teks" onClick={hapus}>Hapus tanggal</button>}
            </div>

            <div className="bawah">
              {pilihan.length > 0 && (
                <>
                  <p id="sekalian">Sekalian sewa</p>
                  <div className="pilihan" role="group" aria-labelledby="sekalian">
                    {pilihan.map((u) => {
                      const ikut = tambahan.includes(u.id);
                      return (
                        <button key={u.id} data-tambah={u.id} aria-pressed={ikut} onClick={() => setTambahan(ikut ? tambahan.filter((x) => x !== u.id) : [...tambahan, u.id])}>
                          <span><b>{u.nama}</b><small>{rp(u.tarif)}</small></span>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ikut ? "M20 6 9 17l-5-5" : "M12 5v14M5 12h14"} /></svg>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="hasil" aria-live="polite">
                {biaya ? (
                  <>
                    <div><h2>{rp(biaya.total)}</h2><p>{biaya.hari} hari{paket.length > 1 && `, ${paket.length} barang`}{lepas.length > 0 && <span className="salah">. {lepas.map((u) => u.nama).join(", ")} tidak kosong</span>}</p></div>
                    <div className="kanan"><b>{rp(biaya.dp)}</b><p>DP 50%</p></div>
                  </>
                ) : tolak && tolak.alasan !== "tanggal" ? (
                  <div>
                    <b className="salah">Bentrok dengan jadwal {tolak.alasan === "bentrok" && tolak.booking.penyewa}</b>
                    <p>{ganti ? `${ganti.nama} kosong di tanggal itu.` : "Unit sejenis penuh. Pilih tanggal lain."}</p>
                  </div>
                ) : (
                  <p>{ambil ? "Kapan barang dikembalikan?" : "Kapan barang diambil?"}</p>
                )}
              </div>
              {ganti ? (
                <button className="utama" onClick={() => buka(ganti.id)}><span>Pakai {ganti.nama}</span></button>
              ) : (
                <button className="utama" disabled={!biaya} onClick={() => book(paket.map((u) => u.id), ambil!, kembali!)}>Booking{paket.length > 1 && ` ${paket.length} barang`}</button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
