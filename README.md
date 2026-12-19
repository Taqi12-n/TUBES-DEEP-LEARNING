# Sistem Konsultasi Pra-Makeup Berbasis Deep Learning

Tugas Besar Deep Learning (S1 Sistem Informasi, Telkom University).
Studi kasus: **Rintan Erlyn Make Up Artist** (Trenggalek, Jawa Timur).

Sistem menerima foto wajah, lalu memprediksi **jenis kulit** (dry / normal / oily) dan
**bentuk wajah** (heart / oblong / oval / round / square) memakai dua model EfficientNet-B0,
kemudian (tahap berikutnya) memberi rekomendasi pra-makeup berbasis aturan (rule-based).
Deteksi jerawat di luar cakupan.

> **Status:** model, praproses, skrip uji, dan **API backend (FastAPI)** sudah ada. Rekomendasi pra-makeup dan antarmuka web sedang dikerjakan.

## Struktur

```
backend/app/       main.py (API FastAPI), face.py (deteksi wajah), classifiers.py (pembungkus model)
backend/tests/     uji otomatis API (pytest)
backend/scripts/   skrip uji cepat: coba_kulit.py, coba_bentuk.py
models/            model_jenis_kulit.keras, model_bentuk_wajah.keras, yunet.onnx, konfigurasi_model.json
notebooks/         catatan lengkap pelatihan (apa adanya, termasuk percobaan yang tidak berhasil)
docs/              hasil_evaluasi.md (angka, percobaan, keterbatasan)
```

## Mencoba model dari terminal

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate    |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

python backend/scripts/coba_kulit.py   foto_wajah.jpg
python backend/scripts/coba_bentuk.py  foto_wajah.jpg
```

Keluarannya: kotak wajah, label prediksi, tingkat keyakinan, dan probabilitas tiap kelas.

## Menjalankan API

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
lingkungan `AMBANG_KEYAKINAN`), dan daftar `peringatan` (wajah kecil, terpotong, lebih dari satu wajah, keyakinan rendah).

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
