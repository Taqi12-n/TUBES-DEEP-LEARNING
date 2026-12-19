"""API sistem konsultasi pra-makeup (FastAPI).

Jalankan dari folder utama repositori:
    uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
Dokumentasi interaktif: http://localhost:8000/docs
"""
import io
import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image

from .classifiers import PengklasifikasiBentuk, PengklasifikasiKulit
from .face import DetektorWajah, potong_dari_kotak
from .rekomendasi import Perekomendasi

FOLDER_MODEL = Path(__file__).resolve().parents[2] / "models"
FOLDER_FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
UKURAN_MAKS_BYTE = 10 * 1024 * 1024          # foto maksimum 10 MB
PIKSEL_MAKS = 40_000_000                     # tolak foto yang terlalu besar (40 megapiksel)
JENIS_DIIZINKAN = {"image/jpeg", "image/png", "image/webp"}
WAJAH_MIN_PX = 100                           # wajah lebih kecil dari ini -> beri peringatan

# PILIHAN DESAIN (bukan hasil kalibrasi): hasil dengan keyakinan di bawah ambang ditandai "kurang yakin".
AMBANG_KEYAKINAN = float(os.getenv("AMBANG_KEYAKINAN", "0.5"))

_state: dict = {}
_kunci = threading.Lock()                    # prediksi satu per satu (aman untuk Keras)


@asynccontextmanager
async def _siklus(app: FastAPI):
    _state["detektor"] = DetektorWajah(FOLDER_MODEL / "yunet.onnx")
    _state["kulit"] = PengklasifikasiKulit(FOLDER_MODEL)
    _state["bentuk"] = PengklasifikasiBentuk(FOLDER_MODEL)
    _state["rekomendasi"] = Perekomendasi()
    _state["rekomendasi"].periksa(_state["kulit"].kelas, _state["bentuk"].kelas)
    yield
    _state.clear()


app = FastAPI(title="Konsultasi Pra-Makeup", version="0.1.0", lifespan=_siklus)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "*").split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def _tandai(hasil: dict) -> dict:
    return {**hasil, "kurang_yakin": hasil["keyakinan"] < AMBANG_KEYAKINAN}


@app.get("/kesehatan")
def kesehatan():
    """Cek apakah layanan hidup dan model sudah termuat."""
    return {"status": "ok", "model_termuat": sorted(k for k in _state), "ambang_keyakinan": AMBANG_KEYAKINAN}


@app.post("/analisis")
def analisis(file: UploadFile = File(..., description="Foto wajah (JPEG/PNG/WebP, maks 10 MB)")):
    """Foto wajah -> jenis kulit + bentuk wajah (beserta tingkat keyakinan) + rekomendasi pra-makeup.

    Foto diproses di memori dan TIDAK disimpan.
    """
    if file.content_type not in JENIS_DIIZINKAN:
        raise HTTPException(415, "Format foto harus JPEG, PNG, atau WebP.")
    data = file.file.read(UKURAN_MAKS_BYTE + 1)
    if len(data) > UKURAN_MAKS_BYTE:
        raise HTTPException(413, "Ukuran foto maksimum 10 MB.")
    try:
        lebar, tinggi = Image.open(io.BytesIO(data)).size
    except Exception:
        raise HTTPException(400, "File tidak dapat dibaca sebagai foto.")
    if lebar * tinggi > PIKSEL_MAKS:
        raise HTTPException(413, "Resolusi foto terlalu besar. Kecilkan fotonya terlebih dahulu.")
    bgr = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if bgr is None:
        raise HTTPException(400, "File tidak dapat dibaca sebagai foto.")

    wajah = _state["detektor"].semua(bgr)
    if not wajah:
        raise HTTPException(
            422, "Wajah tidak ditemukan. Gunakan foto wajah menghadap depan dengan cahaya cukup.")
    kotak = wajah[0]                          # wajah terbesar

    peringatan = []
    if len(wajah) > 1:
        peringatan.append("Terdeteksi lebih dari satu wajah; yang dianalisis adalah wajah terbesar.")
    tinggi_f, lebar_f = bgr.shape[:2]
    x, y, w, h = kotak
    toleransi = int(0.03 * max(w, h))
    if x < -toleransi or y < -toleransi or x + w > lebar_f + toleransi or y + h > tinggi_f + toleransi:
        peringatan.append(
            "Wajah terpotong di tepi foto. Bentuk wajah butuh seluruh wajah (dahi sampai dagu) terlihat.")
    if min(kotak[2], kotak[3]) < WAJAH_MIN_PX:
        peringatan.append("Wajah pada foto terlalu kecil; hasil bisa kurang akurat. Dekatkan kamera.")

    # Satu deteksi, dua potongan (aturan praproses tiap model berbeda, sama seperti saat pelatihan)
    pot_kulit, _ = potong_dari_kotak(bgr, kotak, margin=0.25)
    pot_bentuk, _ = potong_dari_kotak(bgr, kotak, margin=0.25, sisi_maks=PengklasifikasiBentuk.SISI_MAKS)
    with _kunci:
        kulit = _tandai(_state["kulit"].prediksi(pot_kulit))
        bentuk = _tandai(_state["bentuk"].prediksi(pot_bentuk))
    if kulit["kurang_yakin"] or bentuk["kurang_yakin"]:
        peringatan.append(
            "Keyakinan model rendah pada sebagian hasil. Anggap sebagai saran awal, bukan kepastian.")

    return {
        "wajah": {"kotak": kotak, "jumlah_terdeteksi": len(wajah)},
        "jenis_kulit": kulit,
        "bentuk_wajah": bentuk,
        "rekomendasi": _state["rekomendasi"].rekomendasi(kulit["label"], bentuk["label"]),
        "peringatan": peringatan,
    }


# Website (frontend). Dipasang PALING AKHIR agar rute API di atas tetap didahulukan.
app.mount("/", StaticFiles(directory=FOLDER_FRONTEND, html=True), name="frontend")
