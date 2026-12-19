# Rancangan frontend: website konsultasi pra-makeup

Tanggal: 2026-12-20. Status: menunggu persetujuan Mufid.

## Maksud dan alasan

Website ini dipakai dalam dua cara. MUA (Rintan Erlyn) mengunggah foto bare face yang dikirim kliennya, atau klien mengunggah fotonya sendiri. Tidak ada login. Setelah hasil keluar, klien tahu jenis kulitnya (menentukan makeup apa yang akan dipakai MUA) dan bentuk wajahnya (menentukan teknik yang dipakai MUA). Sudut pandangnya adalah sudut pandang MUA: halaman menjawab "apa yang akan dikerjakan pada wajah saya".

Website juga bahan demo Tugas Besar Deep Learning, jadi harus mudah dijalankan oleh kelompok.

## Tujuan

- Satu alur: ambil foto, lalu lihat hasil. Ada dua cara mengambil foto: unggah dari galeri, atau buka kamera dengan bingkai pemandu posisi wajah.
- Nyaman di ponsel (klien kemungkinan besar membuka dari HP), tetap rapi di laptop.
- Hasil berbentuk "Rencana rias" berurutan (mockup Hasil B): ringkasan jenis kulit dan bentuk wajah, lalu langkah persiapan kulit, base, contour dan highlight, blush, alis. Tiap langkah diberi tanda asalnya (dari kulit atau dari bentuk wajah).
- Jujur soal keterbatasan: banner "rekomendasi masih draf", peringatan dari API tampil apa adanya, dan keyakinan model ada di bagian bawah dengan catatan bahwa keyakinan tinggi tidak menjamin benar.
- Pesan galat dari API (415, 400, 413, 422) ditampilkan dengan bahasa yang sama dan ada jalan untuk mencoba foto lain.
- Dijalankan dengan satu perintah `uvicorn`.

## Bukan tujuan

- Login, akun, riwayat konsultasi, penyimpanan foto atau hasil.
- Mengirim hasil ke Rintan secara otomatis (tidak ada penyimpanan di backend).
- Pemeriksaan posisi wajah otomatis saat kamera menyala (endpoint `/posisi` atau deteksi wajah di browser). Bingkai pemandu bersifat statis; keputusan itu dapat ditinjau ulang kelak.
- Deteksi jerawat, pemesanan, pembayaran.
- Bahasa selain Indonesia.

## Anti-tujuan (gagal walau secara teknis jalan)

- Klien mengira hasil adalah kepastian atau saran yang sudah divalidasi MUA.
- Foto tersimpan atau terkirim ke pihak lain.
- Halaman tidak terbaca atau tidak bisa dipakai di layar ponsel.

## Batasan

- HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa build (sesuai proposal).
- Memanggil `POST /analisis` (kolom `file`) dan membaca bentuk keluarannya yang ada sekarang, termasuk `rekomendasi`, `peringatan`, `kurang_yakin`, dan `wajah.kotak`.
- Dilayani oleh FastAPI dari folder `frontend/` pada alamat `/`, dipasang setelah semua route API supaya `/docs`, `/analisis`, `/kesehatan` tetap berfungsi.
- Alamat API diambil dari satu pengaturan (`frontend/config.js`, bawaan sama dengan asal halaman) agar website bisa dipisah dari API kelak.
- Kamera browser hanya jalan di `localhost` atau alamat HTTPS. Bila kamera tidak tersedia atau izin ditolak, halaman menampilkan penjelasan dan mengarahkan ke unggah dari galeri, yang selalu berfungsi.
- Foto tidak disimpan di sisi mana pun. Repo tidak boleh menyimpan foto uji.

## Pendekatan yang dipertimbangkan

- **A. HTML/CSS/JS biasa di `frontend/`, dilayani FastAPI** (dipilih). Satu perintah, satu alamat, tanpa CORS, tanpa Node. Kekurangan: website dan API terpasang bersama; dapat dipisah dengan mengubah alamat API.
- **B. HTML/CSS/JS di `frontend/`, dibuka terpisah.** Mudah dipasang di hosting statis, tetapi dua server saat dicoba dan CORS harus benar.
- **C. React dengan Vite.** Berlebihan untuk satu alur, butuh Node dan build, tidak sesuai proposal.

Mufid memilih A pada 2026-12-20.

## Keputusan yang sudah ditetapkan

- Dua cara mengambil foto: unggah dari galeri dan kamera. Pemandu kamera berupa bingkai oval dan teks tetap ("Posisikan wajah di dalam bingkai, hadap depan, cahaya cukup"), tanpa pemeriksaan otomatis; pengguna menekan tombol ambil foto sendiri. Mufid memilih opsi ini (dibanding pemandu hidup lewat backend atau pustaka deteksi wajah di browser) agar sederhana.

- Tata letak hasil mengikuti mockup Hasil B (dipilih Mufid). Mockup ada di artifact "Mockup halaman konsultasi pra-makeup".
- Beranda: judul, dua tombol pengambilan foto (Pilih dari galeri, Buka kamera), tips foto (wajah menghadap depan, bare face, seluruh wajah terlihat, tidak tertutup), catatan foto tidak disimpan.

## Keputusan saya (belum diperiksa Mufid)

- Rancang ponsel dahulu (lebar 390 px), lalu melebar rapi di layar besar.
- Label Indonesia: dry = Kering, normal = Normal, oily = Berminyak; Heart = Hati, Oblong = Panjang, Oval = Oval, Round = Bulat, Square = Persegi.
- Langkah "Rencana rias" disusun di frontend dari `rekomendasi`: Persiapan kulit (`persiapan_kulit`), Base (`primer`, `foundation`, `bedak`, `setting`), Contour dan highlight (`contour`, `highlight`), Blush (`blush`), Alis (`alis`). Entri "hindari" tampil sebagai catatan kecil.
- Teks banner draf diambil dari `rekomendasi.status` supaya ikut berubah saat Rintan sudah memvalidasi.
- Kotak wajah digambar di atas foto yang ditampilkan lokal di browser (foto tidak diunggah ke mana pun selain `/analisis`).
- Setelah foto diambil dari kamera, pengguna melihat pratinjau dan memilih Pakai foto ini atau Ulangi, sebelum dianalisis. Kamera depan (selfie) dipakai secara bawaan, pratinjau boleh dicerminkan seperti cermin, tetapi foto yang dikirim tidak dicerminkan.
- Selama menunggu hasil (model butuh beberapa detik), tombol dinonaktifkan dan ada keterangan "sedang menganalisis".
- Fitur tidak memakai pustaka JavaScript pihak ketiga.

## Diserahkan ke pembangun

Rincian visual (warna, jarak, tipografi) mengikuti mockup. Struktur berkas, nama fungsi, dan cara menguji di browser ditentukan saat membangun, dengan syarat: ada uji backend yang memastikan `/` menyajikan halaman dan `/analisis` serta `/docs` tetap berfungsi.

## Rencana langkah commit (kerja bertahap, tanpa push oleh Claude)

1. Menyajikan folder `frontend/` dari FastAPI, halaman beranda statis, dan uji.
2. Unggah foto dari galeri, panggil `/analisis`, tampilkan status memproses dan pesan galat.
3. Halaman hasil (Hasil B) dengan banner draf, peringatan, dan keyakinan model.
4. Kamera dengan bingkai pemandu, pratinjau, dan penanganan izin kamera ditolak.
5. Pemolesan (kotak wajah di foto, aksesibilitas, layar besar) dan pembaruan README.
