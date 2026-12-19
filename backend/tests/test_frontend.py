"""Uji penyajian frontend. Jalankan dari folder utama:  pytest backend/tests -q"""
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def klien():
    with TestClient(app) as c:
        yield c


def test_beranda_disajikan(klien):
    r = klien.get("/")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/html")
    assert "Konsultasi Pra-Makeup" in r.text


def test_berkas_statis(klien):
    assert klien.get("/js/config.js").status_code == 200
    assert klien.get("/css/style.css").status_code == 200


def test_rute_api_tetap_hidup(klien):
    r = klien.get("/kesehatan")
    assert r.status_code == 200 and r.json()["status"] == "ok"
    assert klien.get("/docs").status_code == 200
    assert klien.get("/openapi.json").status_code == 200
