"""Uji aturan rekomendasi (tanpa memuat model). Jalankan: pytest backend/tests -q"""
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.rekomendasi import Perekomendasi  # noqa: E402

KONF = json.loads((Path(__file__).resolve().parents[2] / "models" / "konfigurasi_model.json")
                  .read_text(encoding="utf-8"))
KELAS_KULIT = KONF["kulit"]["kelas"]
KELAS_BENTUK = KONF["bentuk"]["kelas"]


@pytest.fixture(scope="module")
def perekomendasi():
    return Perekomendasi()


def test_semua_kelas_model_punya_aturan(perekomendasi):
    perekomendasi.periksa(KELAS_KULIT, KELAS_BENTUK)   # gagal bila ada kelas tanpa aturan


@pytest.mark.parametrize("kulit", KELAS_KULIT)
@pytest.mark.parametrize("bentuk", KELAS_BENTUK)
def test_semua_kombinasi(perekomendasi, kulit, bentuk):
    r = perekomendasi.rekomendasi(kulit, bentuk)
    assert r["jenis_kulit"]["label"] == kulit
    assert r["bentuk_wajah"]["label"] == bentuk
    for kolom in ("persiapan_kulit", "primer", "foundation", "bedak"):
        assert r["jenis_kulit"][kolom]
    for kolom in ("contour", "highlight", "blush", "alis"):
        assert r["bentuk_wajah"][kolom]


def test_kelas_tanpa_aturan_ditolak(perekomendasi):
    with pytest.raises(ValueError, match="bentuk_wajah.Diamond"):
        perekomendasi.periksa(KELAS_KULIT, KELAS_BENTUK + ["Diamond"])
