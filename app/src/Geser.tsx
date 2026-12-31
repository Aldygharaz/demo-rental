import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { selisihHari, tambahHari } from "./aturan";
import { angka, hariPanjang, hariPendek, tgl } from "./format";
import { RENTANG, useToko } from "./toko";

/**
 * Deret hari yang digeser. Posisi gulir 0..akhir dipetakan ke hari 0..14, jadi hari yang
 * terpilih ikut berjalan dari kiri ke kanan dan rak berubah selama jari bergerak.
 */
export function Geser() {
  const { hariIni, tanggal, lihat } = useToko();
  const pilih = selisihHari(hariIni, tanggal);
  const ref = useRef<HTMLDivElement>(null);
  const tarik = useRef<{ x: number; awal: number; jalan: boolean } | null>(null);

  const jarak = () => ref.current!.scrollWidth - ref.current!.clientWidth;
  const hariDiGulir = () => Math.round((ref.current!.scrollLeft / jarak()) * RENTANG);
  const gulirKe = (i: number, halus: boolean) =>
    ref.current!.scrollTo({
      left: (i / RENTANG) * jarak(),
      behavior: halus && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant",
    });

  // Tanggal berubah dari luar (Booking, Reset, Ke hari ini): deret menyusul.
  useLayoutEffect(() => {
    if (hariDiGulir() !== pilih) gulirKe(pilih, false);
  }, [pilih]);

  const tombol = (e: KeyboardEvent) => {
    const n = { ArrowRight: pilih + 1, ArrowLeft: pilih - 1, Home: 0, End: RENTANG }[e.key];
    if (n === undefined || n < 0 || n > RENTANG) return;
    e.preventDefault();
    lihat(tambahHari(hariIni, n));
    ref.current!.querySelectorAll("button")[n].focus({ preventScroll: true });
  };
  // Sentuhan memakai gulir bawaan; tetikus butuh ditarik.
  const turun = (e: PointerEvent) => {
    if (e.pointerType === "mouse") tarik.current = { x: e.clientX, awal: ref.current!.scrollLeft, jalan: false };
  };
  const gerak = (e: PointerEvent) => {
    const t = tarik.current;
    if (!t) return;
    if (!e.buttons) return void (tarik.current = null);
    if (Math.abs(e.clientX - t.x) > 4) t.jalan = true;
    if (t.jalan) ref.current!.scrollLeft = t.awal - (e.clientX - t.x);
  };

  const panah = (arah: 1 | -1) => (
    <button
      className="panah" aria-label={arah < 0 ? "Hari sebelumnya" : "Hari berikutnya"} disabled={pilih === (arah < 0 ? 0 : RENTANG)}
      onClick={() => lihat(tambahHari(hariIni, pilih + arah))}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={arah < 0 ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} /></svg>
    </button>
  );

  return (
    <div className="deret">
      {panah(-1)}
      <div
        className="geser" ref={ref} role="group" aria-label="Tanggal yang dilihat" onKeyDown={tombol}
        onScroll={() => lihat(tambahHari(hariIni, hariDiGulir()))} onPointerDown={turun} onPointerMove={gerak}
        onClickCapture={(e) => { if (tarik.current?.jalan) e.stopPropagation(); tarik.current = null; }}
      >
        {Array.from({ length: RENTANG + 1 }, (_, i) => tambahHari(hariIni, i)).map((t, i) => (
          <button
            key={t} onClick={() => gulirKe(i, true)} tabIndex={i === pilih ? 0 : -1} draggable={false}
            aria-current={i === pilih ? "date" : undefined} aria-label={`${hariPanjang(t)} ${tgl(t)}`}
          >
            <small>{i ? hariPendek(t) : "Hari ini"}</small>
            <b>{angka(t)}</b>
          </button>
        ))}
      </div>
      {panah(1)}
    </div>
  );
}
