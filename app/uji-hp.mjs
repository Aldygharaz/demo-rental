// Uji di HP asli lewat Wi-Fi yang sama: node uji-hp.mjs
// Buka alamat yang tercetak di HP, atau kirim ke chat WhatsApp sendiri lalu ketuk dari sana.
// Halaman menggeser tanggal sendiri, menampilkan angkanya, dan mencatatnya di ../desain/tahap-5/hasil-hp.jsonl.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = join(import.meta.dirname, "dist"), HASIL = join(import.meta.dirname, "../desain/tahap-5");
const PORT = Number(process.argv[2] ?? 4180);
const TIPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

const ukur = () => {
  let lcp = 0, ketuk = 0;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) lcp = Math.round(e.startTime); }).observe({ type: "largest-contentful-paint", buffered: true }); } catch {}
  const frame = () => new Promise(requestAnimationFrame);
  const kirim = (o) => fetch("hasil", { method: "POST", body: JSON.stringify(o) }).catch(() => {});
  (async () => {
    const mulai = performance.now();
    while (document.querySelector(".kanvas")?.style.opacity !== "1") {
      if (performance.now() - mulai > 20000) return kirim({ gagal: "3D tidak muncul dalam 20 detik", daftar: !!document.querySelector(".rak .daftar"), ua: navigator.userAgent });
      await frame();
    }
    const siap3D = Math.round(performance.now());
    await new Promise((r) => setTimeout(r, 1500));
    const geser = document.querySelector(".geser"), maks = geser.scrollWidth - geser.clientWidth, d = [];
    const t0 = performance.now();
    let lalu = t0;
    for (;;) {
      const t = await frame(), p = (t - t0) / 6000;
      d.push(t - lalu);
      lalu = t;
      if (p >= 1) break;
      geser.scrollLeft = maks * (0.5 - 0.5 * Math.cos(p * Math.PI * 4));
    }
    geser.scrollLeft = 0;
    const urut = d.slice(2).sort((a, b) => a - b), rata = urut.reduce((a, b) => a + b) / urut.length;
    const kanvas = document.querySelector(".kanvas canvas"), gl = kanvas.getContext("webgl2"), info = gl.getExtension("WEBGL_debug_renderer_info");
    const hasil = {
      gambarPertama: lcp || Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0), siap3D,
      fps: Math.round(1000 / rata), frameLambat95: Math.round(urut[Math.floor(urut.length * 0.95)]),
      layar: innerWidth + "x" + innerHeight, dprHP: devicePixelRatio, dprRak: +(kanvas.width / kanvas.clientWidth).toFixed(2),
      gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "", ua: navigator.userAgent,
    };
    kirim(hasil);
    const k = document.createElement("div");
    k.style.cssText = "position:fixed;z-index:9;left:8px;top:8px;padding:8px 12px;border-radius:10px;background:#111214;color:#fff;font:600 14px/20px sans-serif;white-space:pre";
    const tulis = () => { k.textContent = `Gambar pertama ${hasil.gambarPertama} ms\n3D siap ${siap3D} ms\n${hasil.fps} fps saat digeser\nKetukan terlama ${ketuk} ms\nKetuk kotak ini untuk menutup`; };
    tulis();
    k.onclick = () => { kirim({ ketukanTerlama: ketuk, ua: navigator.userAgent }); k.remove(); };
    document.body.append(k);
    addEventListener("click", async (e) => { const a = e.timeStamp; await frame(); await frame(); ketuk = Math.max(ketuk, Math.round(performance.now() - a)); tulis(); }, true);
  })();
};

createServer((q, s) => {
  if (q.method === "POST" && q.url === "/hasil") {
    let isi = "";
    q.on("data", (c) => { isi += c; if (isi.length > 4000) q.destroy(); });
    q.on("end", () => {
      try {
        const baris = JSON.stringify({ waktu: new Date().toISOString(), ...JSON.parse(isi) });
        mkdirSync(HASIL, { recursive: true });
        appendFileSync(join(HASIL, "hasil-hp.jsonl"), baris + "\n");
        console.log(baris);
      } catch {}
      s.end();
    });
    return;
  }
  const jalur = decodeURIComponent(q.url.split("?")[0]);
  const berkas = normalize(join(DIST, jalur === "/" ? "index.html" : jalur));
  if (!berkas.startsWith(DIST) || !extname(berkas) || !existsSync(berkas)) return s.writeHead(404).end();
  let isi = readFileSync(berkas);
  // Tercatat begitu halaman diminta, supaya kelihatan apakah HP sampai ke komputer ini atau tidak.
  if (berkas.endsWith("index.html")) console.log("dibuka", q.socket.remoteAddress, q.headers["user-agent"]);
  if (berkas.endsWith("index.html")) isi = Buffer.from(isi.toString().replace("</body>", `<script>(${ukur})()</script></body>`));
  const kepala = { "Content-Type": TIPE[extname(berkas)] ?? "application/octet-stream", "Cache-Control": "no-store" };
  if (/\.(html|js|css)$/.test(berkas)) { isi = gzipSync(isi); kepala["Content-Encoding"] = "gzip"; }
  s.writeHead(200, kepala).end(isi);
}).listen(PORT, () => {
  console.log("Buka salah satu di HP (Wi-Fi yang sama):");
  for (const [nama, a] of Object.entries(networkInterfaces())) for (const x of a) if (x.family === "IPv4" && !x.internal) console.log(`  http://${x.address}:${PORT}  (${nama})`);
});
