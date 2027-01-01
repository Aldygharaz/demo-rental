import { createRoot } from "react-dom/client";
import { App } from "./App";
import { khusus, klien } from "./data";
import { teksDiAtas } from "./klien";
import "./gaya.css";

if (khusus) {
  document.title = klien.nama;
  document.documentElement.style.setProperty("--merek", klien.warna);
  document.documentElement.style.setProperty("--di-merek", teksDiAtas(klien.warna));
}
// Link klien lain ditempel di tab yang sama: data dibaca sekali saat dibuka, jadi muat ulang.
addEventListener("hashchange", () => location.reload());

createRoot(document.getElementById("root")!).render(<App />);
