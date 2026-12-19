"""Uji cepat: foto -> deteksi wajah -> prediksi bentuk wajah.

Pemakaian (dari folder utama repositori):
    python backend/scripts/coba_bentuk.py path/ke/foto.jpg [foto2.jpg ...]
"""
import sys
from pathlib import Path

import cv2

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.classifiers import PengklasifikasiBentuk  # noqa: E402
from app.face import DetektorWajah  # noqa: E402

MODEL = Path(__file__).resolve().parents[2] / "models"

detektor = DetektorWajah(MODEL / "yunet.onnx")
bentuk = PengklasifikasiBentuk(MODEL)

for p in sys.argv[1:]:
    img = cv2.imread(p)
    if img is None:
        print(p, "-> gagal dibaca"); continue
    potongan, kotak = detektor.potong(img, margin=0.25, sisi_maks=PengklasifikasiBentuk.SISI_MAKS)
    if potongan is None:
        print(p, "-> wajah tidak ditemukan"); continue
    print(Path(p).name[:30], "| wajah", kotak, "|", bentuk.prediksi(potongan))
