"""Pembungkus model klasifikasi (jenis kulit, nanti bentuk wajah)."""
import json
from pathlib import Path

import cv2
import keras
import numpy as np
import tensorflow as tf

UKURAN = 224


def _jpeg_rgb(bgr, kualitas: int = 95):
    """Meniru data latih: potongan wajah dulu disimpan sebagai JPEG (kualitas 95)
    lalu dibaca TensorFlow. Dibaca dengan decoder TensorFlow yang sama agar identik."""
    ok, buf = cv2.imencode(".jpg", bgr, [cv2.IMWRITE_JPEG_QUALITY, kualitas])
    return tf.image.decode_jpeg(buf.tobytes(), channels=3)  # sudah RGB


class PengklasifikasiKulit:
    """Jenis kulit: dry / normal / oily. Praproses = sama dengan pelatihan."""

    def __init__(self, folder_model: Path):
        konf = json.loads((folder_model / "konfigurasi_model.json").read_text(encoding="utf-8"))
        self.kelas = konf["kulit"]["kelas"]
        self.model = keras.models.load_model(folder_model / konf["kulit"]["file"])

    def siapkan(self, potongan_bgr):
        rgb = _jpeg_rgb(potongan_bgr)
        # resize langsung ke 224x224 (tanpa padding), nilai 0-255, TIDAK dibagi 255
        return tf.image.resize(rgb, (UKURAN, UKURAN)).numpy().astype("float32")

    def prediksi(self, potongan_bgr):
        x = self.siapkan(potongan_bgr)[None]
        p = self.model.predict(x, verbose=0)[0]
        i = int(np.argmax(p))
        return {"label": self.kelas[i],
                "keyakinan": round(float(p[i]), 4),
                "probabilitas": {k: round(float(v), 4) for k, v in zip(self.kelas, p)}}


class PengklasifikasiBentuk:
    """Bentuk wajah: Heart / Oblong / Oval / Round / Square.

    Beda dengan kulit: proporsi wajah adalah fitur utama, jadi foto di-resize
    dengan menjaga proporsi (sisanya diberi bingkai hitam), bukan diratakan jadi persegi.
    """

    SISI_MAKS = 512  # potongan wajah dikecilkan dulu bila lebih besar (seperti saat pelatihan)

    def __init__(self, folder_model: Path):
        konf = json.loads((folder_model / "konfigurasi_model.json").read_text(encoding="utf-8"))
        self.kelas = konf["bentuk"]["kelas"]
        self.model = keras.models.load_model(folder_model / konf["bentuk"]["file"])

    def siapkan(self, potongan_bgr):
        rgb = _jpeg_rgb(potongan_bgr)
        return tf.image.resize_with_pad(rgb, UKURAN, UKURAN).numpy().astype("float32")

    def prediksi(self, potongan_bgr):
        x = self.siapkan(potongan_bgr)[None]
        p = self.model.predict(x, verbose=0)[0]
        i = int(np.argmax(p))
        return {"label": self.kelas[i],
                "keyakinan": round(float(p[i]), 4),
                "probabilitas": {k: round(float(v), 4) for k, v in zip(self.kelas, p)}}
