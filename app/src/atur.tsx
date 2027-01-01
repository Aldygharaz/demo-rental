import { type FormEvent, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { JenisUnit } from "./aturan";
import { ASLI, bacaDaftar, bacaLink, type Barang, type Klien, MAKS, TEMPAT, tulisLink } from "./klien";
import "./gaya.css";
import "./atur.css";

const NAMA: Record<JenisUnit, string> = { bodi: "Bodi", lensa: "Lensa", lampu: "Lampu", tripod: "Tripod" };
const ribuan = (n: number) => (n ? n.toLocaleString("id-ID") : "");
const awal = bacaLink(location.hash) ?? { ...ASLI, nama: "" };
/** Yang kurang dari sebuah barang, atau null kalau sudah lengkap. */
const kurang = (b: Barang) => (!b.nama.trim() ? "Isi nama barang." : b.tarif < 1 ? "Isi harga sewa per hari." : b.tarif > MAKS.tarif ? `Paling mahal Rp${ribuan(MAKS.tarif)}.` : null);

function Baris({ b, ke, ganti, cek }: { b: Barang | null; ke: number; ganti: (b: Barang | null) => void; cek: boolean }) {
  const [harga, setHarga] = useState(() => ribuan(b?.tarif ?? 0));
  if (!b)
    return (
      <li className="tempat kosong">
        <span>Tempat {ke} kosong</span>
        <button type="button" className="teks" onClick={() => { setHarga(""); ganti({ jenis: ASLI.barang[ke - 1]!.jenis, nama: "", tarif: 0 }); }}>Isi</button>
      </li>
    );
  const salah = cek ? kurang(b) : null;
  return (
    <li className="tempat">
      <input
        className="isian nama" aria-label={`Nama barang ${ke}`} placeholder="Nama barang" maxLength={MAKS.nama} value={b.nama}
        aria-invalid={!!salah && !b.nama.trim()} onChange={(e) => ganti({ ...b, nama: e.target.value })}
      />
      <select className="isian" aria-label={`Bentuk barang ${ke}`} value={b.jenis} onChange={(e) => ganti({ ...b, jenis: e.target.value as JenisUnit })}>
        {Object.entries(NAMA).map(([j, n]) => <option key={j} value={j}>{n}</option>)}
      </select>
      <label className="isian harga">
        <span>Rp</span>
        <input
          inputMode="numeric" aria-label={`Harga per hari barang ${ke}`} placeholder="per hari" value={harga} aria-invalid={!!salah && !!b.nama.trim()}
          onChange={(e) => { setHarga(e.target.value); ganti({ ...b, tarif: Number(e.target.value.replace(/\D/g, "").slice(0, 9)) }); }}
          onBlur={() => setHarga(ribuan(b.tarif))}
        />
      </label>
      <button type="button" className="ikon" aria-label={`Kosongkan tempat ${ke}`} onClick={() => ganti(null)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
      {salah && <p className="salah">{salah}</p>}
    </li>
  );
}

/** Demo yang sebenarnya, dimuat ulang sesudah pengetikan berhenti. */
function Pratinjau({ sandi }: { sandi: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [pertama] = useState(sandi);
  const lalu = useRef(sandi);
  useEffect(() => {
    if (sandi === lalu.current) return;
    const t = setTimeout(() => { lalu.current = sandi; ref.current!.contentWindow!.location.replace(`./#${sandi}`); }, 700);
    return () => clearTimeout(t);
  }, [sandi]);
  return <iframe ref={ref} className="pratinjau" title="Pratinjau demo" src={`./#${pertama}`} />;
}

function Atur() {
  const [k, setK] = useState<Klien>(awal);
  const [heks, setHeks] = useState(awal.warna);
  const [versi, setVersi] = useState(0); // baris dibuat ulang setelah daftar ditempel
  const [tempel, setTempel] = useState<string | null>(null);
  const [cek, setCek] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; salah?: boolean } | null>(null);
  const [lebar, setLebar] = useState(() => matchMedia("(min-width: 1000px)").matches);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const m = matchMedia("(min-width: 1000px)"), f = () => setLebar(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  const ubah = (x: Partial<Klien>) => { setK((l) => ({ ...l, ...x })); setPesan(null); };
  const lengkap = !!k.nama.trim() && k.barang.some(Boolean) && k.barang.every((b) => !b || !kurang(b));
  const sandi = lengkap ? tulisLink(k) : null;
  // Isian ikut di alamat halaman ini, jadi tidak hilang saat dimuat ulang dan bisa disimpan sebagai bookmark.
  useEffect(() => { if (sandi && k !== awal) history.replaceState(null, "", `#${sandi}`); }, [sandi, k]);
  const terakhir = useRef(sandi ?? tulisLink({ ...ASLI, nama: "Nama usaha" }));
  if (sandi) terakhir.current = sandi;
  const alamat = new URL(`./#${sandi}`, location.href).href;

  const periksa = () => {
    if (sandi) return true;
    setCek(true);
    setPesan({ salah: true, teks: !k.nama.trim() ? "Isi nama usaha dulu." : k.barang.some(Boolean) ? "Ada barang yang belum lengkap." : "Isi minimal satu barang." });
    requestAnimationFrame(() => form.current!.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    return false;
  };
  const salin = async (e: FormEvent) => {
    e.preventDefault();
    if (!periksa()) return;
    try {
      await navigator.clipboard.writeText(alamat);
      setPesan({ teks: "Link tersalin. Tempel di chat klien." });
    } catch {
      prompt("Salin link ini:", alamat);
    }
  };
  const masukkan = () => {
    const h = bacaDaftar(tempel ?? "");
    if (!h.barang.length) return setPesan({ salah: true, teks: "Harganya belum terbaca. Tulis seperti: Sony A7 IV 350rb" });
    setK((l) => ({ ...l, barang: Array.from({ length: TEMPAT }, (_, i) => h.barang[i] ?? null) }));
    setVersi(versi + 1);
    setTempel(null);
    const catatan = [
      h.lebih ? `${h.lebih} tidak muat.` : "",
      h.tanpaHarga.length ? `Tanpa harga, dilewati: ${h.tanpaHarga.slice(0, 2).join("; ")}${h.tanpaHarga.length > 2 ? `, dan ${h.tanpaHarga.length - 2} lagi` : ""}.` : "",
    ].filter(Boolean).join(" ");
    setPesan({ teks: `${h.barang.length} barang masuk. ${catatan}` });
  };

  return (
    <div className="atur">
      <form ref={form} onSubmit={salin} noValidate>
        <h1>Atur demo klien</h1>
        <div className="identitas">
          <label>Nama usaha
            <input className="isian" value={k.nama} maxLength={MAKS.usaha} placeholder="Sinar Kamera" aria-invalid={cek && !k.nama.trim()} onChange={(e) => ubah({ nama: e.target.value })} />
          </label>
          <div>
            <label htmlFor="heks">Warna tombol</label>
            <span className="isian warna">
              <input type="color" aria-label="Pilih warna" value={k.warna} onChange={(e) => { setHeks(e.target.value); ubah({ warna: e.target.value }); }} />
              <input
                id="heks" value={heks} maxLength={7} spellCheck={false} onBlur={() => setHeks(k.warna)}
                onChange={(e) => { setHeks(e.target.value); const m = /^#?([0-9a-f]{6})$/i.exec(e.target.value.trim()); if (m) ubah({ warna: `#${m[1].toLowerCase()}` }); }}
              />
            </span>
          </div>
        </div>

        <div className="judul">
          <h2>Barang</h2>
          <button type="button" className="teks" aria-expanded={tempel !== null} onClick={() => setTempel(tempel === null ? "" : null)}>{tempel === null ? "Tempel daftar harga" : "Batal"}</button>
        </div>
        {tempel !== null ? (
          <div className="tempel">
            <label htmlFor="daftar">Satu barang per baris, harga di belakang. Isi rak akan diganti.</label>
            <textarea id="daftar" className="isian" rows={8} autoFocus value={tempel} placeholder={"Sony A7 IV 350rb\nSigma 24-70mm f/2.8 200.000\nGodox SL60 100rb"} onChange={(e) => setTempel(e.target.value)} />
            <button type="button" className="lain" disabled={!tempel.trim()} onClick={masukkan}>Masukkan ke rak</button>
          </div>
        ) : (
          <ol key={versi}>
            {k.barang.map((b, i) => (
              <Baris key={i} ke={i + 1} b={b} cek={cek} ganti={(x) => ubah({ barang: k.barang.map((l, n) => (n === i ? x : l)) })} />
            ))}
          </ol>
        )}
        <p className="bantu">Jadwal dan nama penyewa tetap data contoh.</p>

        <div className="aksi">
          <p role="status" className={pesan?.salah ? "salah" : ""}>{pesan?.teks}</p>
          <button className="utama">Salin link</button>
          <a className="lain" href={sandi ? alamat : "#"} target="_blank" rel="noreferrer" onClick={(e) => { if (!periksa()) e.preventDefault(); }}>Buka demo</a>
        </div>
      </form>
      {lebar && <Pratinjau sandi={terakhir.current} />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Atur />);
