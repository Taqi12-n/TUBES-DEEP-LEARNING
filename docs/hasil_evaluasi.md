# Hasil evaluasi model

Semua angka di bawah diambil dari notebook di folder `notebooks/` (bukan dari ingatan).
Metrik utama: **macro F1** (rata-rata F1 semua kelas). Acuan tebak acak: 33% untuk 3 kelas, 20% untuk 5 kelas.

## Persiapan data (kedua dataset)

Foto yang sama atau sangat mirip dikelompokkan (sidik jari visual dHash, selisih <= 5 dari 64 bit).
Kelompok berlabel bentrok dibuang, diambil 1 foto terbesar per kelompok, lalu dibagi ulang 70/15/15
(stratified, random_state=42). Alasannya: ditemukan foto kembar/mirip antara data latih dan data uji (kebocoran data).

| | Jenis kulit | Bentuk wajah |
|---|---|---|
| Foto asli | 3.152 | 5.000 (2 rusak dibuang) |
| Pasangan mirip latih-uji | 16 | 153 |
| Kelompok label bentrok (dibuang) | 24 | 33 |
| Foto bersih | 2.485 | 4.642 |
| Wajah terdeteksi (YuNet) | 2.390 (96,2%) | 4.642 (100%) |
| Latih / validasi / uji (akhir) | 1.670 / 362 / 358 | 3.249 / 696 / 697 |

## Model 1: jenis kulit (dry / normal / oily)

EfficientNet-B0, bobot ImageNet, kepala: GlobalAveragePooling -> Dropout 0,3 -> Dense 3 (softmax).

| Percobaan | Data validasi | Akurasi | Macro F1 |
|---|---|---|---|
| Foto penuh, tanpa potong wajah | 373 | 0,531 | 0,531 |
| Potong wajah margin 25% (tahap 1+2) | 362 | 0,483 | 0,483 |
| Potong wajah 25% + semua lapisan dibuka (v2) | 362 | 0,558 | 0,558 |
| Potong wajah rapat (margin -10%) | 362 | 0,456 | 0,447 |

Catatan: baris "foto penuh" memakai himpunan validasi yang berbeda (373 vs 362 foto), jadi tidak sepenuhnya sebanding.
Aplikasi selalu memotong wajah, sehingga yang relevan adalah baris potong-wajah.

Hasil pada **data uji (358 foto)**:

| Model | Akurasi | Macro F1 |
|---|---|---|
| Tahap 1+2 (seed 42) | 0,497 | 0,496 |
| v2 (semua lapisan dibuka) | 0,531 | 0,530 |

Data uji dipakai dua kali (sekali per model). Kedua angka dilaporkan; model v2 dipilih berdasarkan validasi.
Berkas `models/model_jenis_kulit.keras` adalah hasil **latih ulang** resep v2 (sesi Kaggle sebelumnya hilang);
angka uji latih ulang ini: _belum dicatat_ (diisi setelah dijalankan).

Per kelas (v2, data uji): dry F1 0,502 / normal 0,535 / oily 0,552. Kelas normal paling sering tertukar.

## Model 2: bentuk wajah (Heart / Oblong / Oval / Round / Square)

Arsitektur sama; foto di-resize dengan menjaga proporsi (resize_with_pad) karena proporsi wajah adalah fitur utamanya.
Dua kandidat dari tahap 1 yang sama, dipilih **sebelum** melihat hasil: macro F1 validasi tertinggi; selisih < 2 poin -> pilih yang lebih sederhana (A).

| Kandidat | Pengaturan tahap 2 | Validasi akurasi | Validasi macro F1 |
|---|---|---|---|
| A | 30 lapisan terakhir, lr 1e-5 | 0,543 | 0,543 |
| **B (dipilih)** | semua lapisan, lr 3e-5 | 0,621 | 0,620 |

Hasil **data uji (697 foto), satu kali, hanya kandidat B**: akurasi 0,653, macro F1 0,654.

| Kelas | Presisi | Recall | F1 |
|---|---|---|---|
| Heart | 0,680 | 0,613 | 0,644 |
| Oblong | 0,697 | 0,757 | 0,726 |
| Oval | 0,506 | 0,590 | 0,545 |
| Round | 0,742 | 0,674 | 0,706 |
| Square | 0,669 | 0,630 | 0,649 |

Catatan: output pelatihan kandidat A dan B tidak tersimpan di `notebooks/02_bentuk_wajah_riwayat.ipynb`;
angka validasi di atas berasal dari catatan sesi kerja.

## Keterbatasan

- Label (jenis kulit dan bentuk wajah) subjektif dan noisy; sebagian foto berfilter, makeup tebal, atau berupa meme.
- Foto dari orang yang sama dengan pose berbeda tidak terdeteksi pemeriksaan duplikat, sehingga angka bisa sedikit terlalu bagus.
- Dataset bentuk wajah berisi foto selebriti (studio, makeup); foto selfie klien dapat berbeda.
- Akurasi jenis kulit ~53% dan bentuk wajah ~65%: hasil aplikasi adalah saran awal, bukan vonis.
