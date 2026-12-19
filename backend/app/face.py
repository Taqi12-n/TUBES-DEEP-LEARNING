"""Deteksi dan pemotongan wajah.

Aturannya SAMA dengan saat pelatihan model (lihat notebooks/):
- YuNet (cadangan: Haar cascade), foto dikecilkan dulu bila sisi terpanjang > 640 px
- ambil wajah terbesar
- tambah margin 25% di sekeliling kotak wajah
"""
from pathlib import Path

import cv2


class DetektorWajah:
    def __init__(self, path_yunet: Path, skor_minimal: float = 0.5):
        self._yunet = cv2.FaceDetectorYN.create(
            str(path_yunet), "", (320, 320),
            score_threshold=skor_minimal, nms_threshold=0.3, top_k=50)
        # Cadangan: Haar cascade. Bila file bawaan OpenCV tidak ada, cadangan dimatikan.
        haar = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        self._haar = None if haar.empty() else haar

    def cari(self, bgr):
        """Kembalikan kotak wajah terbesar (x, y, w, h) atau None."""
        semua = self.semua(bgr)
        return semua[0] if semua else None

    def semua(self, bgr):
        """Semua kotak wajah (x, y, w, h), diurutkan dari yang terbesar."""
        t, l = bgr.shape[:2]
        skala = 640 / max(t, l) if max(t, l) > 640 else 1.0
        kecil = cv2.resize(bgr, (int(l * skala), int(t * skala))) if skala < 1 else bgr
        self._yunet.setInputSize((kecil.shape[1], kecil.shape[0]))
        _, hasil = self._yunet.detect(kecil)
        if hasil is not None and len(hasil) > 0:
            urut = sorted(hasil[:, :4], key=lambda b: b[2] * b[3], reverse=True)
            return [[int(v / skala) for v in b] for b in urut]
        if self._haar is None:
            return []
        abu = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        hasil = self._haar.detectMultiScale(abu, 1.1, 4, minSize=(60, 60))
        urut = sorted(hasil, key=lambda b: b[2] * b[3], reverse=True)
        return [[int(v) for v in b] for b in urut]

    def potong(self, bgr, margin: float = 0.25, sisi_maks: int | None = None):
        """Potong wajah terbesar + margin. Kembalikan (potongan_bgr, kotak) atau (None, None)."""
        kotak = self.cari(bgr)
        if kotak is None:
            return None, None
        return potong_dari_kotak(bgr, kotak, margin, sisi_maks)


def potong_dari_kotak(bgr, kotak, margin: float = 0.25, sisi_maks: int | None = None):
    """Potong foto di sekitar kotak wajah + margin (aturan sama dengan pelatihan)."""
    x, y, w, h = kotak
    mx, my = int(w * margin), int(h * margin)
    x0, y0 = max(x - mx, 0), max(y - my, 0)
    x1, y1 = min(x + w + mx, bgr.shape[1]), min(y + h + my, bgr.shape[0])
    if x1 <= x0 or y1 <= y0:
        return None, None
    potongan = bgr[y0:y1, x0:x1]
    if sisi_maks:
        s = sisi_maks / max(potongan.shape[:2])
        if s < 1:
            potongan = cv2.resize(potongan, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    return potongan, [x0, y0, x1 - x0, y1 - y0]
