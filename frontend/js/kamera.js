// Akses kamera. Foto diambil tanpa dicerminkan; pencerminan pratinjau hanya lewat CSS.

// Buka kamera depan dan pasang ke elemen <video>. Melempar galat asli bila gagal.
async function bukaKamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
    audio: false,
  });
  video.srcObject = stream;
  try {
    await video.play();
  } catch (e) {
    // pemutaran otomatis bisa ditolak; autoplay pada elemen tetap menjalankannya
  }
  return stream;
}

// Ambil satu gambar dari video sebagai JPEG (kualitas 0.92), ukuran asli, tidak dicerminkan.
function ambilFoto(video) {
  return new Promise((selesai, gagal) => {
    const lebar = video.videoWidth;
    const tinggi = video.videoHeight;
    if (!lebar || !tinggi) {
      gagal(new Error("Kamera belum siap. Tunggu sebentar lalu coba lagi."));
      return;
    }
    const kanvas = document.createElement("canvas");
    kanvas.width = lebar;
    kanvas.height = tinggi;
    kanvas.getContext("2d").drawImage(video, 0, 0, lebar, tinggi);
    kanvas.toBlob(
      (blob) => (blob ? selesai(blob) : gagal(new Error("Gagal mengambil foto."))),
      "image/jpeg",
      0.92);
  });
}

function hentikanKamera(stream) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
}

function pesanGalatKamera(err) {
  const nama = err && err.name;
  if (nama === "NotAllowedError" || nama === "SecurityError") {
    return "Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau pilih foto dari galeri.";
  }
  if (nama === "NotFoundError" || nama === "OverconstrainedError") {
    return "Kamera tidak ditemukan di perangkat ini. Pilih foto dari galeri.";
  }
  return "Kamera tidak dapat dibuka. Pilih foto dari galeri.";
}

if (typeof module !== "undefined") module.exports = { pesanGalatKamera };
