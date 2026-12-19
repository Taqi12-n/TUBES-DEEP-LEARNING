# Sistem Konsultasi Pra-Makeup Berbasis Deep Learning

Tugas Besar Deep Learning (S1 Sistem Informasi, Telkom University).
Studi kasus: **Rintan Erlyn Make Up Artist** (Trenggalek, Jawa Timur).

Sistem menerima foto wajah, lalu memprediksi **jenis kulit** (dry / normal / oily) dan
**bentuk wajah** (heart / oblong / oval / round / square) memakai dua model EfficientNet-B0,
kemudian memberi rekomendasi pra-makeup berbasis aturan (rule-based).
Deteksi jerawat di luar cakupan.

> **Status:** model, praproses, skrip uji, **API backend (FastAPI)**, **rekomendasi pra-makeup (draf)**, dan
> **website** (unggah dari galeri atau kamera, hasil berupa rencana rias) sudah ada.
> Isi rekomendasi masih draf dan sedang divalidasi MUA.

## Struktur

```
backend/app/       main.py (API FastAPI), face.py (deteksi wajah), classifiers.py (pembungkus model),
                   rekomendasi.py (aturan rekomendasi), aturan/rekomendasi.json (isi rekomendasi)
backend/tests/     uji otomatis API dan penyajian website (pytest)
frontend/          website: index.html, css/style.css, js/ (api, rencana, hasil, kamera, app)
backend/scripts/   skrip uji cepat: coba_kulit.py, coba_bentuk.py
models/            model_jenis_kulit.keras, model_bentuk_wajah.keras, yunet.onnx, konfigurasi_model.json
notebooks/         catatan lengkap pelatihan (apa adanya, termasuk percobaan yang tidak berhasil)
docs/              hasil_evaluasi.md (angka, percobaan, keterbatasan),
                   validasi_rekomendasi.md (lembar periksa rekomendasi untuk MUA)
```

## Membuka website

Jalankan server (lihat bagian berikutnya), lalu buka **http://localhost:8000**. Website dan API satu alamat,
tidak perlu Node atau proses build.

- Dua cara mengambil foto: **Buka kamera** (video tampil di dalam cermin pink dengan bingkai oval pemandu posisi wajah) atau **pilih foto dari galeri**.
- Hasil berupa "Rencana rias" berurutan: persiapan kulit dan base (dari jenis kulit), contour, highlight, blush,
  dan alis (dari bentuk wajah), disertai banner draf, peringatan, dan tingkat keyakinan model.
  Ada juga peta rias polos (tanpa warna kulit) sesuai bentuk wajah: highlight krem keemasan, contour cokelat, blush pink.
- Tampilan bergaya pink-hitam-putih. Font Unbounded dan Manrope disimpan di `frontend/fonts/` (lisensi OFL),
  jadi website tetap tampil tanpa internet.
- **Kamera hanya bisa dipakai lewat `localhost` atau HTTPS.** Dari ponsel lewat alamat jaringan biasa
  (misalnya `http://192.168...`) kamera diblokir browser dan muncul pesan penjelasan; unggah dari galeri tetap berfungsi.
- Website tidak punya login dan tidak menyimpan foto. Mengubah alamat API (bila website dipisah dari API):
  isi `API_BASE` di `frontend/js/config.js`.
- Pemandu kamera berupa bingkai tetap; belum ada pemeriksaan otomatis posisi wajah.

## Mencoba model dari terminal

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate    |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

python backend/scripts/coba_kulit.py   foto_wajah.jpg
python backend/scripts/coba_bentuk.py  foto_wajah.jpg
```

Keluarannya: kotak wajah, label prediksi, tingkat keyakinan, dan probabilitas tiap kelas.

## Menjalankan API dan website

```bash
# dari folder utama repositori (setelah pip install -r requirements.txt)
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

- Dokumentasi interaktif (bisa mencoba unggah foto): http://localhost:8000/docs
- `GET /kesehatan` : cek layanan dan model
- `POST /analisis` : kirim foto wajah (form-data, kolom `file`; JPEG/PNG/WebP, maks 10 MB)

Contoh dengan curl:

```bash
curl -F "file=@foto_wajah.jpg" http://localhost:8000/analisis
```

Keluaran: kotak wajah, jenis kulit, bentuk wajah (masing-masing dengan keyakinan dan probabilitas semua kelas),
penanda `kurang_yakin` (keyakinan < 0,5; ambang ini **pilihan desain**, bukan hasil kalibrasi; ubah lewat variabel
lingkungan `AMBANG_KEYAKINAN`), `rekomendasi` pra-makeup, dan daftar `peringatan` (wajah kecil, terpotong, lebih dari satu wajah, keyakinan rendah).

Foto diproses di memori dan **tidak disimpan**.

Uji otomatis:

```bash
pip install -r requirements-dev.txt
pytest backend/tests -q
# uji dengan foto wajah asli (opsional):
# macOS/Linux:
FOTO_UJI=foto_wajah.jpg pytest backend/tests -q
# Windows PowerShell:
# $env:FOTO_UJI="foto_wajah.jpg"; pytest backend/tests -q
```

Catatan: keyakinan tinggi tidak menjamin hasil benar. Model dilatih pada foto wajah utuh menghadap depan;
foto close-up, wajah tertutup tangan, atau terpotong dapat memberi hasil yakin tetapi keliru.

## Rekomendasi pra-makeup (draf)

Rekomendasi disusun berbasis aturan di `backend/app/aturan/rekomendasi.json`:

- **Jenis kulit** (3 entri) menentukan persiapan kulit, primer, foundation, bedak, dan setting spray.
- **Bentuk wajah** (5 entri) menentukan penempatan contour, highlight, blush, dan bentuk alis.
- Hasil akhir adalah gabungan keduanya (3 × 5 = 15 kombinasi), sehingga MUA cukup memeriksa 8 entri.

Isi saat ini adalah **draf** dari pengetahuan umum makeup dan **belum divalidasi**. Lembar periksanya untuk
MUA ada di [docs/validasi_rekomendasi.md](docs/validasi_rekomendasi.md). Setelah dikoreksi, cukup ubah file JSON
(tanpa mengubah kode) lalu naikkan `versi`. Saat server dinyalakan, sistem mengecek bahwa setiap kelas model
punya aturan.

## Hasil singkat

| Model | Data uji | Akurasi | Macro F1 |
|---|---|---|---|
| Jenis kulit (3 kelas) | 358 foto | 0,531 | 0,530 |
| Bentuk wajah (5 kelas) | 697 foto | 0,653 | 0,654 |

Catatan: berkas model jenis kulit di repositori adalah hasil latih ulang resep yang sama (angka uji ulangnya belum dicatat; lihat docs). Detail percobaan, pembagian data, dan keterbatasan: lihat [docs/hasil_evaluasi.md](docs/hasil_evaluasi.md).

## Dataset (tidak disertakan di repositori)

- Jenis kulit: *Oily, Dry and Normal Skin Types Dataset* (Kaggle, pengguna shakyadissanayake)
- Bentuk wajah: *Face Shape Dataset* (Kaggle, pengguna niten19)

Lisensi dan ketentuan pemakaian dataset mengikuti sumber aslinya.
