"""Uji API. Jalankan dari folder utama:  pytest backend/tests -q

Uji dengan foto wajah asli aktif bila variabel lingkungan FOTO_UJI menunjuk ke sebuah foto:
    FOTO_UJI=/path/ke/foto.jpg pytest backend/tests -q
"""
import io
import os
import sys
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def klien():
    with TestClient(app) as c:      # menjalankan siklus hidup (memuat model)
        yield c


def _png(arr):
    b = io.BytesIO(); Image.fromarray(arr).save(b, "PNG"); return b.getvalue()


def test_kesehatan(klien):
    r = klien.get("/kesehatan")
    assert r.status_code == 200
    assert r.json()["model_termuat"] == ["bentuk", "detektor", "kulit", "rekomendasi"]


def test_format_salah(klien):
    r = klien.post("/analisis", files={"file": ("a.txt", b"halo", "text/plain")})
    assert r.status_code == 415


def test_bukan_foto(klien):
    r = klien.post("/analisis", files={"file": ("a.jpg", b"bukan foto", "image/jpeg")})
    assert r.status_code == 400


def test_tanpa_wajah(klien):
    polos = np.full((300, 300, 3), 128, np.uint8)
    r = klien.post("/analisis", files={"file": ("polos.png", _png(polos), "image/png")})
    assert r.status_code == 422


@pytest.mark.skipif(not os.getenv("FOTO_UJI"), reason="set FOTO_UJI ke sebuah foto wajah")
def test_foto_wajah(klien):
    with open(os.environ["FOTO_UJI"], "rb") as f:
        r = klien.post("/analisis", files={"file": ("foto.jpg", f.read(), "image/jpeg")})
    assert r.status_code == 200
    j = r.json()
    assert j["jenis_kulit"]["label"] in {"dry", "normal", "oily"}
    assert j["bentuk_wajah"]["label"] in {"Heart", "Oblong", "Oval", "Round", "Square"}
    assert abs(sum(j["jenis_kulit"]["probabilitas"].values()) - 1) < 1e-2
    assert abs(sum(j["bentuk_wajah"]["probabilitas"].values()) - 1) < 1e-2
    assert j["rekomendasi"]["jenis_kulit"]["label"] == j["jenis_kulit"]["label"]
    assert j["rekomendasi"]["bentuk_wajah"]["label"] == j["bentuk_wajah"]["label"]
