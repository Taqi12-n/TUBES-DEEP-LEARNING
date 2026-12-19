# Sistem Konsultasi Pra-Makeup Berbasis Deep Learning

Tugas Besar Deep Learning (S1 Sistem Informasi, Telkom University).
Studi kasus: **Rintan Erlyn Make Up Artist** (Trenggalek, Jawa Timur).

Sistem menerima foto wajah, lalu memprediksi **jenis kulit** (dry / normal / oily) dan
**bentuk wajah** (heart / oblong / oval / round / square) memakai dua model EfficientNet-B0,
kemudian (tahap berikutnya) memberi rekomendasi pra-makeup berbasis aturan (rule-based).
Deteksi jerawat di luar cakupan.

> **Status:** model, praproses, dan skrip uji sudah ada. Backend FastAPI, rekomendasi, dan antarmuka web sedang dikerjakan.

## Struktur

```
backend/app/       deteksi wajah (face.py) dan pembungkus model (classifiers.py)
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
