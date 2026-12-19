"""Rekomendasi pra-makeup berbasis aturan (rule-based).

Aturan dibaca dari aturan/rekomendasi.json. Bagian jenis_kulit mengatur persiapan kulit
dan produk dasar, bagian bentuk_wajah mengatur contour, highlight, blush, dan alis.
Rekomendasi akhir = gabungan entri jenis kulit dan entri bentuk wajah hasil prediksi.
"""
import json
from pathlib import Path

PATH_ATURAN = Path(__file__).resolve().parent / "aturan" / "rekomendasi.json"


class Perekomendasi:
    def __init__(self, path_aturan: Path = PATH_ATURAN):
        self.aturan = json.loads(Path(path_aturan).read_text(encoding="utf-8"))

    def periksa(self, kelas_kulit, kelas_bentuk):
        """Pastikan setiap kelas model punya aturan. Gagal di awal lebih baik daripada saat analisis."""
        kurang = [f"jenis_kulit.{k}" for k in kelas_kulit if k not in self.aturan["jenis_kulit"]]
        kurang += [f"bentuk_wajah.{k}" for k in kelas_bentuk if k not in self.aturan["bentuk_wajah"]]
        if kurang:
            raise ValueError(f"Aturan rekomendasi belum ada untuk: {', '.join(kurang)}")

    def rekomendasi(self, jenis_kulit: str, bentuk_wajah: str) -> dict:
        return {
            "versi": self.aturan["versi"],
            "status": self.aturan["status"],
            "jenis_kulit": {"label": jenis_kulit, **self.aturan["jenis_kulit"][jenis_kulit]},
            "bentuk_wajah": {"label": bentuk_wajah, **self.aturan["bentuk_wajah"][bentuk_wajah]},
        }
