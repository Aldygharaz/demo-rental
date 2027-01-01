import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// WhatsApp hanya mau alamat lengkap untuk gambar pratinjau. Vercel mengisi alamat produksinya sendiri saat build;
// di tempat lain isi ALAMAT, misalnya $env:ALAMAT = "https://contoh.com".
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const alamat = (process.env.ALAMAT ?? (vercel && `https://${vercel}`))?.replace(/\/$/, "");
const pratinjau = {
  name: "pratinjau",
  transformIndexHtml: (_: string, { path }: { path: string }) => alamat && !path.startsWith("/atur") ? Object.entries({
    "og:type": "website", "og:locale": "id_ID", "og:url": alamat + "/", "og:title": "Demo Rental",
    "og:description": "Geser tanggal, lihat barang yang tersedia, lalu booking.",
    "og:image": alamat + "/pratinjau.jpg", "og:image:width": "1200", "og:image:height": "630",
  }).map(([property, content]) => ({ tag: "meta", attrs: { property, content }, injectTo: "head" as const })) : [],
};

// Alamat relatif supaya bisa ditaruh di folder mana pun. Kode 3D dan model terpisah dari tampilan awal.
export default defineConfig({ base: "./", assetsInclude: ["**/*.glb"], plugins: [react(), pratinjau], build: { chunkSizeWarningLimit: 1200, rolldownOptions: { input: ["index.html", "atur.html"] } } });
