# PRD: Demo Rental 3D

Web app demo booking rental barang berbentuk rak gudang 3D dengan penggeser tanggal. **Barang ada di rak = tersedia. Barang hilang dan siluetnya menyala = sedang disewa.** Pengunjung harus paham stok dalam 5 detik, tanpa login.

- Tanggal: 28 Desember 2026
- Status: draf
- **Mulai dari Tahap 1 (gambar) saja. Jangan bangun app sebelum gambarnya disetujui. Lihat bagian 11.**
- Nama sementara: Demo Rental
- Contoh usaha: rental kamera

## 1. Keputusan utama

| Topik | Keputusan | Alasan |
| --- | --- | --- |
| Tujuan | Demo untuk calon klien dan portfolio | Yang dijual adalah kesan pertama saat dibuka |
| Penonton | Pemilik rental kamera | Mereka perlu tahu barang mana yang di luar dan kapan kembali |
| Login | Tidak ada, link langsung masuk ke app | Form login menahan pengunjung |
| Backend | Tidak ada | Lingkupnya hanya demo |
| Data | Data contoh di memori, kembali ke awal saat refresh | Setiap pengunjung mulai dari kondisi rapi |
| Perangkat | HP lebih dulu, desktop ikut | Link demo kemungkinan besar dibuka dari WhatsApp |

**Di luar lingkup:** akun, pembayaran asli, kirim WhatsApp asli, unggah KTP, perjanjian sewa, pelacakan lokasi, dan sinkron antarperangkat.

## 2. Konsep 3D

| Konsep | Kelebihan | Kekurangan | Putusan |
| --- | --- | --- | --- |
| Rak gudang hidup | Stok dan jadwal terbaca dalam satu gambar | Perlu label agar siluet tidak membingungkan | **Dipilih** |
| Etalase putar 360° | Barang terlihat menarik | Tidak menunjukkan jadwal | Dipakai di panel detail |
| Peta kota 3D dengan barang bergerak | Dramatis | Butuh pelacak lokasi yang tidak ada | Ditolak |

Penggeser tanggal adalah pembeda utama: kalender booking berubah menjadi rak yang terisi dan kosong.

## 3. Layar utama

- **Atas:** tanggal yang dilihat, jumlah tersedia, jumlah di luar, jumlah telat.
- **Tengah:** rak 3D berisi 12 slot tetap. Satu slot untuk satu unit.
- **Bawah:** penggeser tanggal hari ini sampai +14 hari, filter jenis barang, tombol **Lihat daftar**.
- **Panel unit:** muncul dari bawah di HP, dari kanan di desktop.
- Label "Demo, data contoh" selalu terlihat.

## 4. Status unit

| Kode | Status | Tampilan 3D | Label |
| --- | --- | --- | --- |
| `tersedia` | Tersedia | Barang utuh di rak | Harga per hari |
| `dipesan` | Dipesan, belum diambil | Barang di rak dengan gantungan nama | Tanggal ambil |
| `disewa` | Disewa | Barang hilang, siluet menyala kuning | Penyewa + tanggal kembali |
| `telat` | Telat kembali | Siluet merah berdenyut pelan | Hari telat + denda |

Status tidak boleh hanya dibedakan lewat warna. Label atau ikon wajib ada.

## 5. Alur demo

1. Rak muncul dalam kondisi hari ini: 7 unit di rak dan 5 unit di luar.
2. Pengunjung menggeser tanggal. Barang keluar dan masuk rak mengikuti jadwal.
3. Ia mengetuk kamera. Kamera maju ke depan dan bisa diputar 360°.
4. Ia memilih tanggal ambil dan kembali, lalu melihat total sewa dan DP.
5. Ia menekan **Booking**. Rak berpindah ke tanggal ambil, barang terbang keluar, dan siluetnya menyala. Ini momen utama demo.
6. Jika tanggal bentrok, app menolak dan menawarkan unit sejenis yang kosong.

## 6. Fitur

| Prioritas | Fitur | Selesai jika |
| --- | --- | --- |
| Wajib | Penggeser tanggal 14 hari | Rak berubah tanpa loading |
| Wajib | Detail unit 360° dan jadwalnya | Nomor unit, harga, dan jadwal terlihat |
| Wajib | Booking dengan total dan DP 50% | Hitungan mengikuti aturan di bawah |
| Wajib | Cegah jadwal bentrok | Unit yang sama tidak bisa dibooking dua kali di hari yang sama |
| Wajib | Tandai kembali | Barang kembali ke rak dan siluet padam |
| Wajib | Tampilan daftar 2D | Semua aksi wajib bisa dilakukan tanpa 3D |
| Wajib | Reset demo | Data kembali seperti awal tanpa refresh |
| Tambahan | Denda telat | Denda = tarif harian × hari telat |
| Tambahan | Cek kondisi: titik lecet di model 3D | Titik tersimpan selama halaman terbuka |

### Aturan booking

- Jumlah hari = tanggal kembali − tanggal ambil, minimal 1 hari. Tanggal kembali harus setelah tanggal ambil.
- Total = tarif harian × jumlah hari. DP = 50% dari total.
- Unit terpakai dari tanggal ambil sampai tanggal kembali, termasuk keduanya. Penyewa berikutnya paling cepat mengambil keesokan harinya, supaya ada waktu cek barang.
- `dipesan` berlaku jika unit masih di rak pada tanggal yang dilihat, tetapi ada booking dengan tanggal ambil dalam 2 hari berikutnya.
- Unit `telat` tetap merah di semua tanggal dan tidak bisa dibooking sampai ditandai kembali.
- **Tandai kembali** hanya aktif saat rak menampilkan hari ini.

Contoh: ambil 5 Januari, kembali 7 Januari = 2 hari. Kamera Rp250.000 per hari menjadi total Rp500.000 dan DP Rp250.000. Unit bisa diambil lagi mulai 8 Januari.

## 7. Data contoh

| Jenis | Unit | Tarif per hari |
| --- | --- | --- |
| Bodi kamera | 4 | Rp250.000 |
| Lensa | 4 | Rp150.000 |
| Tripod | 2 | Rp50.000 |
| Lampu | 2 | Rp100.000 |

Kondisi hari ini: 6 tersedia, 1 dipesan, 4 disewa, 1 telat. Bentuk barang generik tanpa logo merek, dan semua nama penyewa fiktif.

```ts
type JenisUnit = "bodi" | "lensa" | "tripod" | "lampu";

type Unit = {
  id: string;          // "BODI-01"
  nama: string;
  jenis: JenisUnit;
  tarif: number;       // 250000
  slot: number;        // posisi di rak, 1-12
};

type Booking = {
  id: string;
  unitId: string;
  penyewa: string;
  ambil: string;       // ISO, dihitung dari hari ini
  kembali: string;     // ISO, dihitung dari hari ini
  dikembalikan?: string;
};
```

Status unit tidak disimpan. Status dihitung dari daftar booking dan tanggal yang dilihat, supaya rak dan jadwal tidak bisa berbeda. Tanggal contoh dihitung dari hari ini supaya demo tidak terlihat basi.

## 8. Masuk cepat dan mulus

1. HTML dan ringkasan tampil bersama gambar diam hasil render Blender.
2. Kode 3D dan rak dimuat di belakang. Tampilan daftar sudah bisa dipakai.
3. Adegan 3D siap dengan sudut kamera yang sama persis dengan gambar diam.
4. Gambar memudar dalam 300 ms, lalu siluet menyala.
5. Model detail untuk putaran 360° baru dimuat saat unit diketuk. Model rak tampil dulu sampai model detail siap.

Angka berikut adalah target awal, diuji di HP Android kelas menengah pada jaringan 4G.

| Ukuran | Target |
| --- | --- |
| Gambar pertama tampil | ≤ 1,5 detik |
| 3D bisa disentuh | ≤ 4 detik |
| Gambar diam | ≤ 120 KB |
| JavaScript terkompresi | ≤ 350 KB |
| Model dan tekstur awal | ≤ 1,5 MB |
| Model detail per jenis | ≤ 400 KB |
| Draw call per frame | ≤ 60 |
| Segitiga di layar | ≤ 100.000 |
| Kehalusan | ≥ 50 fps saat tanggal digeser |
| Respons ketukan | ≤ 100 ms |

**Cadangan:**

- HP lemah: resolusi render diturunkan otomatis.
- WebGL tidak tersedia: langsung tampil daftar 2D.
- `prefers-reduced-motion`: barang muncul dan hilang tanpa animasi terbang atau denyut.

## 9. Produksi 3D

Blender membuat model dan cahaya; Three.js menjalankannya di browser. File `.blend` tidak dibuka oleh pengunjung.

1. Buat satu rak dan empat model barang: bodi, lensa, tripod, lampu.
2. Buat dua versi tiap barang: ringan untuk rak, detail untuk putaran 360°.
3. Buat siluet dari bentuk versi ringan, dengan material menyala.
4. Panggang cahaya dan bayangan rak ke tekstur (bake). Jangan pakai lampu real-time per slot.
5. Gabungkan material ke satu atlas tekstur.
6. Beri nama posisi sesuai data, misalnya `slot_01` sampai `slot_12`.
7. Ekspor ke GLB, kompres dengan Meshopt dan KTX2.
8. Render gambar diam dari kamera yang sama dengan kamera web.

**Gaya:** gudang mini yang bersih, rak netral, barang gelap. Siluet kuning menjadi warna paling kuat di layar.

## 10. Stack

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Aplikasi | Vite + React + TypeScript | Hasil build statis, tidak butuh server |
| 3D | Three.js + React Three Fiber | Jadwal dan adegan memakai data yang sama |
| Data demo | Zustand + JSON | Ringan; nanti sumbernya bisa diganti API |
| Hosting | Cloudflare Pages | Situs statis disajikan dari CDN |

Adegan hanya digambar ulang saat ada perubahan (`frameloop="demand"`), supaya baterai awet.

## 11. Urutan kerja dan persetujuan

**Aturan untuk pelaksana (orang atau AI): kerjakan satu tahap, tunjukkan hasilnya, lalu berhenti.** Jangan mulai tahap berikutnya sebelum pemilik menulis "setuju". Diam, atau komentar tanpa kata setuju, berarti belum disetujui.

| Tahap | Yang dibuat | Yang belum boleh dibuat | Lanjut jika |
| --- | --- | --- | --- |
| **1. Gambar** | 2 arah visual untuk layar utama di ukuran HP. Setelah satu dipilih: gambar rak di dua tanggal berbeda, panel unit, dan momen Booking | Kode app, model Blender | Pemilik memilih satu arah dan menyetujui semua gambarnya |
| **2. Prototipe kotak polos** | Link yang bisa diklik: 12 kotak di rak, siluet, penggeser tanggal, booking, dan cegah bentrok dengan tes otomatis | Model Blender, animasi halus, fitur tambahan | Pemilik setuju, dan 4 dari 5 orang bisa membedakan tersedia dan disewa tanpa diberi tahu |
| **3. Satu barang jadi** | Satu bodi kamera Blender di rak dan di putaran 360°, dipasang di prototipe | Barang lain | Pemilik setuju, dan batas performa terpenuhi di HP |
| **4. Demo lengkap** | Semua barang, semua fitur wajib, tampilan daftar, gambar diam, transisi, cadangan | Fitur tambahan | Pemilik setuju, dan syarat selesai terpenuhi |
| **5. Poles dan rilis** | Perbaikan dari masukan, fitur tambahan yang dipilih, uji di HP Android, iPhone, dan browser bawaan WhatsApp | - | Pemilik menyetujui rilis |

### Aturan revisi

- Perubahan tata letak, gaya, dan warna diselesaikan di Tahap 1, saat perubahan masih berupa gambar.
- Perubahan alur dan perilaku diselesaikan di Tahap 2, sebelum ada model Blender.
- Setiap revisi menunjukkan sebelum → sesudah, hanya pada bagian yang berubah.
- Hal yang sudah disetujui dikunci. Jika ingin diubah lagi, pelaksana menyebutkan dulu bagian mana yang harus dikerjakan ulang.
- Ide baru di tengah jalan dicatat di "Keputusan terbuka", tidak langsung dikerjakan.

## 12. Syarat selesai

- [ ] 4 dari 5 penguji bisa membedakan tersedia dan disewa dalam 5 detik
- [ ] 4 dari 5 penguji berhasil membooking barang tanpa bantuan
- [ ] Tidak ada cara membuat booking bentrok, termasuk lewat tampilan daftar
- [ ] Semua batas performa terpenuhi di HP uji
- [ ] Semua aksi wajib berjalan lewat tampilan daftar

## 13. Risiko

| Risiko | Dampak | Penanganan |
| --- | --- | --- |
| Siluet menyala dikira barang tersedia | Salah baca stok | Label "Disewa" selalu tampil; diuji di tahap kotak polos |
| 3D indah tetapi lambat | Pengunjung menutup link | Batas performa dicek di setiap tahap |
| Bentuk barang meniru merek asli | Masalah merek dagang | Model generik, tanpa logo dan nama merek |
| Pembuatan model terlalu lama | Demo tidak selesai | Empat model saja, dipakai ulang untuk 12 unit |
| Klien mengira demo siap pakai | Salah harapan | Label "Demo, data contoh" selalu terlihat |

## 14. Keputusan terbuka

- Nama dan warna merek.
- Sumber model. Usulan: rak dibuat sendiri, barang memakai aset CC0 yang disesuaikan setelah lisensinya dicek.
