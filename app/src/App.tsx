import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { statusUnit, type JenisUnit, type Status } from "./aturan";
import { Daftar } from "./Daftar";
import { khusus, klien, namaUnit, susunanAsli, units } from "./data";
import { hariPanjang, rentang, rp, tgl } from "./format";
import { Geser } from "./Geser";
import { Jaring } from "./Jaring";
import { diLuar, label, namaJenis } from "./label";
import { Panel } from "./Panel";
import { tugas } from "./pemilik";
import { kotakSlot } from "./susunan";
import { useToko } from "./toko";
import { Tugas } from "./Tugas";

const JEDA = 700;
const LAMA_TERBANG = 1900;
const SELA = 120; // jarak berangkat antarbarang dalam satu paket, sama dengan TERBANG.sela di Unit3D
/** Gambar diam yang rasionya terdekat. Sama dengan index.html dan model3d/potret.mjs; layar lebar punya potret sendiri karena tinggi kartunya tetap. */
function berkasDiam(w: number, h: number) {
  const map = susunanAsli ? "diam" : "diam/kosong"; // barang klien beda susunan: rak kosong dulu, barangnya menyusul
  const dekat = (d: number[]) => d.reduce((x, y) => (Math.abs(y - (h / w) * 100) < Math.abs(x - (h / w) * 100) ? y : x));
  if (w >= 450 && w < 540) return `${map}/tablet-${dekat([105, 121, 138, 150])}.webp`;
  if (w < 376) return `${map}/kecil-${dekat([91, 105, 113, 121, 138, 150])}.webp`;
  return w < 450 ? `${map}/${dekat([105, 115, 125, 138, 150])}.webp` : `${map}/lebar-${dekat([88, 98, 108, 122, 138, 150])}.webp`;
}
const Rak = lazy(async () => {
  const [{ siapkan }, m] = await Promise.all([import("./model"), import("./Rak")]);
  await siapkan();
  return m;
});
function adaWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
const saringan: ("semua" | JenisUnit)[] = (["semua", "bodi", "lensa", "tripod", "lampu"] as const).filter((j) => j === "semua" || units.some((u) => u.jenis === j));
const Ikon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

export function App() {
  const { hariIni, tanggal, bookings, unitId, kabar, berubah, buka, lihat, tutupKabar, reset } = useToko();
  const [jenis, setJenis] = useState<"semua" | JenisUnit>("semua");
  const [daftar, setDaftar] = useState(false);

  // Setelah Booking, barang masih terlihat sebentar di tanggal ambil sebelum keluar dari rak.
  const [masihAda, setMasihAda] = useState<string[]>([]);
  const [terbang, setTerbang] = useState<string[]>([]);
  // Tanpa 3D (WebGL tidak ada, gagal dimuat, atau mati berulang), rak diganti daftar.
  const [ada3d, setAda3d] = useState(adaWebGL);
  const [siap, setSiap] = useState(false);
  const [ulang, setUlang] = useState(0);
  const hilang = useCallback(() => { setSiap(false); setUlang((n) => n + 1); }, []);
  const sudahSiap = useCallback(() => setTimeout(() => setSiap(true), 320), []);
  const pakaiRak = ada3d && ulang < 3;
  const gagal = useCallback(() => setAda3d(false), []);
  useLayoutEffect(() => {
    if (kabar?.jenis !== "booking" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTerbang([]);
      return setMasihAda([]);
    }
    setMasihAda(kabar.unitIds);
    setTerbang(kabar.unitIds);
    const t = [setTimeout(() => setMasihAda([]), JEDA), setTimeout(() => setTerbang([]), LAMA_TERBANG + kabar.unitIds.length * SELA)];
    return () => t.forEach(clearTimeout);
  }, [kabar]);

  const status = useMemo<Status[]>(
    () => units.map((u) => (masihAda.includes(u.id) ? { kode: "tersedia" } : statusUnit(u, bookings, tanggal, hariIni))),
    [bookings, tanggal, hariIni, masihAda],
  );
  const cocok = (j: JenisUnit) => jenis === "semua" || jenis === j;
  const isi = units.map((unit, i) => ({ unit, status: status[i] })).filter((x) => cocok(x.unit.jenis));
  const luar = isi.filter((x) => diLuar(x.status)).length;
  const telat = isi.filter((x) => x.status.kode === "telat").length;
  const tersedia = isi.filter((x) => x.status.kode === "tersedia").length;
  const wadah = useRef<HTMLDivElement>(null);
  const [ukuran, setUkuran] = useState<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = wadah.current!;
    const ukur = () => setUkuran([el.clientWidth, el.clientHeight]);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const kotak = useMemo(() => (ukuran ? kotakSlot(...ukuran) : []), [ukuran]);

  const unit = units.find((u) => u.id === unitId);
  const [bukaTugas, setBukaTugas] = useState(false);
  const jumlahTugas = useMemo(() => {
    const t = tugas(units, bookings, hariIni);
    return t.telat.length + t.kembali.length + t.ambil.length;
  }, [bookings, hariIni]);
  return (
    <main>
      <header className="atas">
        <div className="baris">
          <strong>{klien.nama}</strong>
          <span className="demo">
            <small>Demo, data contoh</small>
            {berubah && <button className="teks" onClick={reset}>Reset</button>}
          </span>
        </div>
        <h1>{hariPanjang(tanggal)}, {tgl(tanggal)}</h1>
        <p className="jumlah">
          <b>{tersedia}</b> tersedia, <b>{luar}</b> di luar
          {telat > 0 && <span className="salah"> (<b>{telat} telat</b>)</span>}
          {tanggal > hariIni
            ? <button className="teks" onClick={() => lihat(hariIni)}>Ke hari ini</button>
            : <button className="teks" onClick={() => setBukaTugas(true)}>{jumlahTugas || "Lihat"} tugas<span className="lega"> hari ini</span></button>}
        </p>
      </header>

      <div className="rak" ref={wadah}>
        {daftar || !pakaiRak ? <Daftar isi={isi} /> : (
          <>
            {/* Urutan lapisan: gambar diam, kartu, kanvas 3D, lalu tombol. Barang yang terbang lewat di depan kartu. */}
            {ukuran && !siap && tanggal === hariIni && !berubah && (
              <img className="diam" src={berkasDiam(...ukuran)} alt="" style={{ height: Math.min(ukuran[1], ukuran[0] * 1.5) }} />
            )}
            {kotak.map((k, slot) => {
              const i = units.findIndex((u) => u.slot === slot + 1);
              if (i < 0) return <div key={slot} className="rel" aria-hidden style={{ left: k.left, top: k.top + k.height - k.label, width: k.width, height: k.label }}><div className="kartu" /></div>;
              const [a, b] = label(units[i], status[i]);
              return (
                <div key={slot} data-kartu={units[i].id} className={`rel ${status[i].kode}`} aria-hidden style={{ left: k.left, top: k.top + k.height - k.label, width: k.width, height: k.label }}>
                  <div className="kartu"><b>{a}</b><span>{b}</span></div>
                </div>
              );
            })}
            {ukuran && (
              <Jaring onGagal={gagal}>
                <Suspense fallback={null}>
                  <Rak key={ulang} w={ukuran[0]} h={ukuran[1]} status={status} terbang={terbang} onSiap={sudahSiap} onHilang={hilang} />
                </Suspense>
              </Jaring>
            )}
            {kotak.length > 0 && units.map((u, i) => {
              const k = kotak[u.slot - 1];
              const [a, b] = label(u, status[i]);
              return (
                <button
                  key={u.id} data-unit={u.id} onClick={() => buka(u.id)} disabled={!cocok(u.jenis)}
                  className={`slot ${status[i].kode}${kabar?.unitIds.includes(u.id) ? " sorot" : ""}`}
                  aria-label={khusus && a === u.nama ? `${a}, ${b}` : `${u.nama}, ${a} ${b}`}
                  style={{ left: k.left, top: k.top, width: k.width, height: k.height }}
                />
              );
            })}
          </>
        )}
      </div>

      <footer>
        <Geser />
        <div className="alat">
          {kabar ? (
            <div className="hasil kabar" role="status">
              {kabar.jenis === "booking" ? (
                <>
                  <div><h2><span>{kabar.unitIds.length > 1 ? `${kabar.unitIds.length} barang` : namaUnit(kabar.unitIds[0])}</span> dibooking</h2><p>{rentang(kabar.ambil, kabar.kembali)}, {kabar.hari} hari</p></div>
                  <div className="kanan"><b>{rp(kabar.total)}</b><p>DP {rp(kabar.dp)}</p></div>
                </>
              ) : (
                <div><h2><span>{kabar.unitIds.length > 1 ? `${kabar.unitIds.length} barang` : namaUnit(kabar.unitIds[0])}</span> sudah kembali</h2><p>Bisa dibooking lagi.</p></div>
              )}
              <button className="ikon" onClick={tutupKabar} aria-label="Tutup pesan"><Ikon d="M18 6 6 18M6 6l12 12" /></button>
            </div>
          ) : (
            <>
              <div className="saring" role="group" aria-label="Jenis barang">
                {saringan.map((j) => (
                  <button key={j} aria-pressed={j === jenis} onClick={() => setJenis(j)}><span>{j === "semua" ? "Semua" : namaJenis[j]}</span></button>
                ))}
              </div>
              {pakaiRak && <button className="kedua" onClick={() => setDaftar(!daftar)}>
                <Ikon d={daftar ? "M3 3h18v18H3zM3 9h18M3 15h18" : "M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"} />
                <span>{daftar ? "Lihat rak" : "Lihat daftar"}</span>
              </button>}
            </>
          )}
        </div>
        {pakaiRak && <div className="samping"><Daftar isi={isi} /></div>}
      </footer>
      {bukaTugas && <Tugas tutup={() => setBukaTugas(false)} />}
      {unit && <Panel unit={unit} ada3d={pakaiRak} />}
    </main>
  );
}
