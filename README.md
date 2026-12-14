# SUPERCAR INDEX

**[Buka dashboard di Vercel](https://supercar-index.vercel.app/)** · [Galeri](https://supercar-index.vercel.app/#galeri) · [Analitik](https://supercar-index.vercel.app/#analitik) · [Katalog](https://supercar-index.vercel.app/#katalog)

SUPERCAR INDEX membantu pembaca membandingkan tenaga dan harga mobil sport. Pengguna bisa memilih merek atau tahun, membatasi rentang harga dan HP, lalu membuka spesifikasi yang mendasari suatu hasil. Semua perhitungan berlangsung di peramban. Aplikasi statis ini menggunakan HTML, CSS, JavaScript murni dan Chart.js tanpa server aplikasi, basis data atau login.

![Ringkasan desktop dengan foto McLaren 600LT oleh Adrian4297, CC BY-SA 4.0](docs/desktop.webp)

[Tampilan ponsel](docs/smartphone.webp) · [Galeri desktop](docs/galeri-desktop.webp) · [Galeri ponsel](docs/galeri-smartphone.webp) · [Kredit dan lisensi foto](FOTO.md)

## Sumber dan unit analisis

[Sports Car Prices dataset](https://www.kaggle.com/datasets/rkiattisak/sports-car-prices-dataset), karya **Kiattisak Rattanaporn** (`rkiattisak`), versi 2, diperbarui 11 Maret 2023, tersedia dengan [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Unduhan berasal dari [API Kaggle](https://www.kaggle.com/api/v1/datasets/download/rkiattisak/sports-car-prices-dataset). Berkas asli `Sport car price.csv` disimpan tanpa perubahan isi di [data/source.csv](data/source.csv).

| Kolom | Arti |
| --- | --- |
| Car Make dan Car Model | Merek dan nama model sesuai sumber |
| Year | Tahun model |
| Engine Size (L) | Volume dalam liter atau deskripsi penggerak |
| Horsepower | Tenaga dalam HP |
| Torque (lb-ft) | Torsi dalam pound-foot |
| 0-60 MPH Time (seconds) | Detik untuk berakselerasi dari diam hingga 60 mph |
| Price (in USD) | Harga dalam dolar AS |

Galeri memuat **178 pasangan merek dan nama model** dari 38 merek. Nama diambil persis dari hasil normalisasi spasi. Sebagai contoh, Audi RS7 dan Audi RS 7 tetap dapat ditelusuri sebagai dua label. Angka 178 menghitung label unik dan tidak menyatakan bahwa ada 178 rancangan mobil yang berbeda.

Satu entri adalah satu kombinasi delapan nilai setelah normalisasi. Jumlah kendaraan pada kartu ringkasan menghitung entri. Model yang sama dengan spesifikasi atau harga berbeda dapat muncul beberapa kali. Dataset tidak memiliki VIN, catatan transaksi atau angka penjualan.

## Pembersihan dan validasi

[Proses Python](scripts/prepare.py) memeriksa SHA-256 berkas sumber, membaca CSV dengan aturan kutip, menormalkan spasi, menghapus koma ribuan dan memvalidasi tipe, nilai positif serta tahun model. Mesin numerik diberi satuan L. Deskripsi listrik dan hibrida dipertahankan. Nilai mesin dan torsi yang tidak tersedia disimpan sebagai `null` dan ditampilkan sebagai tanda pisah. Tidak ada imputasi.

| Tahap berurutan | Dikeluarkan | Tersisa |
| --- | ---: | ---: |
| CSV awal tanpa judul | 0 | 1.007 |
| HP yang hanya menyatakan batas bawah dengan tanda + | 6 | 1.001 |
| Satu Tesla Roadster dengan HP tertulis 10.000 | 1 | 1.000 |
| Duplikat seluruh kolom setelah normalisasi | 289 | 711 |

Angka 10.000 HP pada baris 887 dipisahkan sebagai keputusan analitis karena jauh dari kelompok lain dan tidak dapat divalidasi dari sumber. Angkanya tidak diganti dengan perkiraan. Nomor baris CSV dihitung mulai dari 1 untuk judul. Nomor yang dipertahankan menjadi `id` di [cars.json](public/cars.json) dan muncul pada detail. [Daftar pengecualian](data/excluded.json) mencatat alasan untuk seluruh baris yang disisihkan.

Hasil tanpa filter mencakup **711 entri, 38 merek, rata-rata 624,19 HP dan US$388.255,20**. Tiap baris berbobot sama. Kartu membulatkan HP ke satu desimal dan harga ke dolar terdekat. Pemisah angka mengikuti lokal Indonesia.

## Cara membaca

- **Galeri** menampilkan hingga 12 model per halaman, 15 halaman saat semua filter kosong. Pilih foto untuk menampilkannya di atas, tombol Detail untuk melihat spesifikasinya atau jumlah entri untuk membuka seluruh baris model itu di katalog. Jika beberapa baris cocok, penampil memakai entri pertama menurut urutan sumber. Pemilihan foto di atas tidak menyaring statistik sampai model dipilih melalui tombol jumlah entri.
- **Penampil** mendukung tombol arah, usap horizontal, zoom, pergeseran tampilan, dan mode layar penuh dalam halaman. Satu sudut tersedia per model. Tidak ada rotasi 360°. Kartu baru meminta gambar saat mendekati area pandang. Saat berkas atau lisensi tidak tersedia, penanda “Foto belum tersedia” menggantikan gambar.
- **Ringkasan** menampilkan jumlah entri, merek berbeda, rata-rata HP dan rata-rata harga. Grafik kecil menggambarkan distribusi per 100 HP, porsi lima merek terbanyak dan sisanya, rerata pada skala 0–2.000 HP, serta persentil harga berskala log. Beberapa indikator disembunyikan pada layar kecil atau angka panjang.
- **Diagram batang** mengurutkan merek menurut rata-rata HP. Pilih delapan teratas atau gulir daftar semua merek. Arahkan penunjuk atau sentuh batang untuk melihat rerata dan jumlah entri.
- **Grafik garis** menghubungkan rerata HP pada tahun model yang tersedia. Tahun tanpa data dilewati. Jarak antartitik seragam sehingga kemiringan garis tidak mengukur laju perubahan per tahun. Tooltip menampilkan ukuran sampel.
- **Diagram lingkaran** menghitung porsi tiap merek dari hasil aktif. Bila ada lebih dari tujuh merek, enam terbesar ditampilkan dan sisanya masuk ke Lainnya. Persentase dibulatkan secara terpisah.
- **Diagram sebar** menempatkan HP pada sumbu X dan harga USD pada sumbu Y logaritmik. Nilai tooltip tetap dalam dolar. Beberapa titik bisa berimpit.
- **Katalog** menampilkan sepuluh entri per halaman. Pencarian merek dan model serta semua filter diterapkan bersama pada ringkasan, galeri, keempat grafik dan katalog. Batas harga dan HP bersifat inklusif. Pengurutan dan halaman hanya mengubah urutan tampilan katalog. Pilih baris untuk membuka detail.

## Keterbatasan

Sebanyak 399 entri berasal dari tahun model 2021 dan 268 dari 2022. Tahun 1965 dan 2014 masing-masing hanya diwakili satu entri. Hasil mencerminkan sampel Kaggle. Harga historis tidak disesuaikan dengan inflasi, kondisi mobil atau lokasi. Harga ekstrem bisa menarik rata-rata ke atas. Nama merek seperti Mercedes-AMG dan Mercedes-Benz dipertahankan terpisah. Label model, spesifikasi dan deskripsi mesin mengikuti sumber dan mungkin tidak konsisten. Data tidak diverifikasi terhadap pabrikan. Hubungan harga dengan tenaga tidak menunjukkan sebab akibat.

## Menjalankan dan menguji

Jalankan dari akar proyek dengan Python 3.10 atau lebih baru. JSON sudah disertakan sehingga tahap pertama hanya diperlukan untuk memproses ulang data.

```sh
python scripts/prepare.py
python tests/data_test.py
python tests/media_test.py
python scripts/audit.py
python -m http.server 4187 --bind 127.0.0.1 --directory public
```

Buka [localhost](http://127.0.0.1:4187). Gunakan HTTP agar modul JavaScript dan permintaan JSON dapat dimuat. Untuk menguji dari terminal kedua, sediakan Node.js, npm dan Google Chrome.

```sh
npm ci
npm test
npm run screenshots
node tests/decode.cjs https://supercar-index.vercel.app
node tests/qa.cjs https://supercar-index.vercel.app
```

Skrip audit memeriksa objek Git, indeks, berkas terlacak, pesan dan alamat commit dengan pola lokal tanpa mencetak nilai rahasia. Kontak lama pada commit awal GitHub ditandai untuk peninjauan. Pemeriksaan pola tidak menjamin semua jenis informasi sensitif terdeteksi.

Pengujian Playwright memeriksa 15 halaman galeri, pencarian lintas bagian dan jalur menuju katalog, lalu mencocokkan KPI dengan data, memeriksa grafik dan tooltip, menguji galeri, navigasi, filter, pencarian, pengurutan, halaman, detail, data kosong dan kesalahan konsol. Uji lokal juga menjalankan axe-core dan menyimulasikan kegagalan unduhan data. Tangkapan layar dibuat di `screenshots/`. Pengujian produksi tanpa login mencakup 1440 × 900 dan 390 × 844 piksel. Pemeriksaan lebar halaman juga mencakup 320, 375, 768 dan 1280 piksel. Chrome berhasil mendekode 178 foto utama dan 178 pratinjau dari domain publik. Hasil simulasi Chrome tidak menggantikan pengukuran pengguna nyata atau audit aksesibilitas manual.

## Publikasi dan lisensi aset

Vercel melayani isi direktori `public/` secara statis. Konfigurasi [vercel.json](vercel.json) menentukan direktori keluaran dan header saat proyek diimpor dari akar repo. Rilis awal dikirim langsung melalui plugin Vercel. Paket npm hanya dipakai untuk pengujian. Untuk membuat ulang pratinjau secara opsional, sediakan Sharp 0.35.6 lalu jalankan `node scripts/thumbnails.cjs`.

- Data asli dan hasil pengolahannya mengikuti [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Perubahan dijelaskan di atas.
- Chart.js 4.5.1 memakai [lisensi MIT](public/vendor/chart-LICENSE.md). Bundel mencakup @kurkle/color 0.3.2 (MIT, Jukka Kurkela). Komentar lisensi dipertahankan dan referensi peta sumber dihapus.
- Font Inter Latin variabel dari @fontsource-variable/inter 5.3.2 menggunakan [SIL Open Font License 1.1](public/vendor/inter-LICENSE.txt).
- Semua 178 foto model berasal dari [Wikimedia Commons](https://commons.wikimedia.org/). [FOTO.md](FOTO.md) memuat sumber, nama kreator, dan lisensi per berkas. Setiap versi hasil konversi WebP mengikuti lisensi foto sumbernya. Nama, desain dan merek dagang kendaraan tetap milik pemegang hak masing-masing.
- Ukuran minimum foto utama 1280 × 720 piksel. Setiap kartu memuat pratinjau WebP selebar maksimal 420 piksel dari foto yang sama. Pratinjau mengikuti lisensi foto utama. Jika pratinjau tidak tersedia, kartu mencoba berkas HD sebelum menampilkan penanda. WebP dikompresi, disesuaikan resolusinya, dan tidak memuat EXIF atau XMP. Antarmuka dapat memotong tepi foto di kartu. Tampilan penuh menampilkan seluruh bingkai. Foto merupakan referensi visual berdasarkan model dan generasi yang dapat diidentifikasi. Tidak tersedia VIN atau penanda generasi di CSV. Tahun pemotretan, warna, bodi, varian dan tahun spesifikasi dapat berbeda. Entri yang meragukan diberi keterangan tambahan di detail. Contohnya Tesla Roadster ditampilkan sebagai prototipe.
- Monogram, ikon garis dan elemen instrumen dibuat dalam SVG untuk proyek ini. Referensi arah visual adalah CarWhisperer karya Fantik Studio dari tangkapan layar yang diberikan pengguna. Gambar referensi tidak didistribusikan.
