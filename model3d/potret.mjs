// Potret gambar diam dari adegan web, supaya sudutnya sama persis. Jalankan "npm run build" dan "npx vite preview --port 4199" di app dulu.
// Pakai: node potret.mjs <folder puppeteer-core> [nama gambar...] ; hasil ke app/public/diam/*.png, lalu ubah ke webp.
import { createRequire } from "node:module";
const p = createRequire(process.argv[2] + "/")("puppeteer-core");
const b = await p.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let map = "";
const hanya = process.argv.slice(3);
const potret = async (nama, w, r) => {
  if (hanya.length && !hanya.includes(map + nama)) return;
  const g = await b.newPage();
  g.on("pageerror", (e) => console.log("ERR", e.message)); g.on("console", (m) => m.type() !== "log" && console.log(m.type(), m.text().slice(0, 300)));
  await g.evaluateOnNewDocument((kosong) => { window.__potret = 1; if (kosong) window.__kosong = 1; }, !!map);
  await g.setViewport({ width: w, height: 1200, deviceScaleFactor: 2 });
  await g.goto("http://localhost:4199/", { waitUntil: "load" });
  await g.addStyleTag({ content: `.rak{flex:none!important;height:${(w * r) / 100}px!important} main{max-width:none!important} .slot,.rel,.diam{visibility:hidden!important} .kanvas{transition:none!important}` });
  await g.waitForFunction(() => document.querySelector(".kanvas")?.style.opacity === "1", { timeout: 15000 });
  await new Promise((s) => setTimeout(s, 700));
  await (await g.$(".rak")).screenshot({ path: new URL(`../app/public/diam/${map}${nama}.png`, import.meta.url).pathname.slice(1).replaceAll("%20", " ") });
  await g.close();
};
// Dua putaran: rak contoh, lalu rak tanpa barang (diam/kosong) untuk link klien yang susunannya beda.
for (const x of ["", "kosong/"]) {
map = x;
// Satu per satu: Chrome menjeda tab yang tidak di depan.
for (const r of [91, 105, 113, 121, 138, 150]) await potret("kecil-" + r, 360, r);
for (const r of [105, 115, 125, 138, 150]) await potret(r, 390, r);
for (const r of [105, 121, 138]) await potret("tablet-" + r, 512, r);
await potret("tablet-150", 480, 150);
for (const r of [88, 98, 108, 122, 138, 150]) await potret("lebar-" + r, 600, r);
}
await b.close();
