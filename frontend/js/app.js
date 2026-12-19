// Alur layar: beranda -> memproses -> hasil / galat.

const UKURAN_MAKS_BYTE = 10 * 1024 * 1024;

const el = {
  input: document.getElementById("input-foto"),
  btnGaleri: document.getElementById("btn-galeri"),
  btnAnalisis: document.getElementById("btn-analisis"),
  btnGanti: document.getElementById("btn-ganti"),
  blokPilih: document.getElementById("blok-pilih"),
  blokPratinjau: document.getElementById("blok-pratinjau"),
  pratinjau: document.getElementById("pratinjau"),
  pesanPilih: document.getElementById("pesan-pilih"),
  pesanGalat: document.getElementById("pesan-galat"),
  btnKamera: document.getElementById("btn-kamera"),
  video: document.getElementById("video"),
  blokLive: document.getElementById("blok-live"),
  blokHasilFoto: document.getElementById("blok-hasil-foto"),
  fotoKamera: document.getElementById("foto-kamera"),
  btnAmbil: document.getElementById("btn-ambil"),
  btnBatalKamera: document.getElementById("btn-batal-kamera"),
  btnPakai: document.getElementById("btn-pakai"),
  btnUlangi: document.getElementById("btn-ulangi"),
};

let fotoTerpilih = null;
let urlPratinjau = null;
let sedangKirim = false;
let streamAktif = null;
let blobKamera = null;
let urlFotoKamera = null;
window.hasilTerakhir = null;

function tampilkanLayar(nama) {
  let aktif = null;
  document.querySelectorAll("[data-layar]").forEach((s) => {
    s.hidden = s.dataset.layar !== nama;
    s.tabIndex = -1;
    if (!s.hidden) aktif = s;
  });
  // Pindahkan fokus ke layar baru agar pembaca layar dan papan ketik tidak tertinggal di layar lama.
  if (aktif) {
    aktif.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function tampilkanPesanPilih(teks) {
  el.pesanPilih.textContent = teks || "";
  el.pesanPilih.hidden = !teks;
}

function lepasPratinjau() {
  if (urlPratinjau) URL.revokeObjectURL(urlPratinjau);
  urlPratinjau = null;
  el.pratinjau.removeAttribute("src");
}

function aturFoto(foto) {
  lepasPratinjau();
  fotoTerpilih = foto;
  if (foto) {
    urlPratinjau = URL.createObjectURL(foto);
    el.pratinjau.src = urlPratinjau;
  }
  el.blokPilih.hidden = !!foto;
  el.blokPratinjau.hidden = !foto;
}

function matikanKamera() {
  hentikanKamera(streamAktif);
  streamAktif = null;
  el.video.srcObject = null;
}

function lepasFotoKamera() {
  if (urlFotoKamera) URL.revokeObjectURL(urlFotoKamera);
  urlFotoKamera = null;
  blobKamera = null;
  el.fotoKamera.removeAttribute("src");
}

function tampilkanBlokKamera(live) {
  el.blokLive.hidden = !live;
  el.blokHasilFoto.hidden = live;
}

async function nyalakanKamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    tampilkanPesanPilih("Kamera hanya bisa dipakai lewat localhost atau HTTPS. Pilih foto dari galeri.");
    return false;
  }
  try {
    streamAktif = await bukaKamera(el.video);
  } catch (e) {
    streamAktif = null;
    tampilkanPesanPilih(pesanGalatKamera(e));
    return false;
  }
  tampilkanPesanPilih("");
  lepasFotoKamera();
  tampilkanBlokKamera(true);
  tampilkanLayar("kamera");
  return true;
}

function ulang() {
  matikanKamera();
  lepasFotoKamera();
  aturFoto(null);
  el.input.value = "";
  tampilkanPesanPilih("");
  tampilkanLayar("beranda");
}

el.btnGaleri.addEventListener("click", () => el.input.click());
el.btnGanti.addEventListener("click", () => {
  ulang();
  el.input.click();
});

el.input.addEventListener("change", () => {
  const foto = el.input.files && el.input.files[0];
  if (!foto) return;
  if (foto.size > UKURAN_MAKS_BYTE) {
    el.input.value = "";
    aturFoto(null);
    tampilkanPesanPilih("Ukuran foto maksimum 10 MB.");
    return;
  }
  tampilkanPesanPilih("");
  aturFoto(foto);
});

async function mulaiAnalisis() {
  if (sedangKirim || !fotoTerpilih) return;
  sedangKirim = true;
  el.btnAnalisis.disabled = true;
  tampilkanLayar("memproses");
  try {
    window.hasilTerakhir = await analisis(fotoTerpilih);
    renderHasil(window.hasilTerakhir, urlPratinjau);
    tampilkanLayar("hasil");
  } catch (e) {
    el.pesanGalat.textContent = e instanceof GalatAPI
      ? e.message
      : "Terjadi kesalahan tak terduga. Coba lagi.";
    tampilkanLayar("galat");
  } finally {
    sedangKirim = false;
    el.btnAnalisis.disabled = false;
  }
}

el.btnAnalisis.addEventListener("click", mulaiAnalisis);

document.querySelectorAll('[data-aksi="ulang"]').forEach((b) => b.addEventListener("click", ulang));

el.btnKamera.addEventListener("click", nyalakanKamera);

el.btnAmbil.addEventListener("click", async () => {
  try {
    blobKamera = await ambilFoto(el.video);
  } catch (e) {
    matikanKamera();
    tampilkanLayar("beranda");
    tampilkanPesanPilih(e.message);
    return;
  }
  matikanKamera();
  urlFotoKamera = URL.createObjectURL(blobKamera);
  el.fotoKamera.src = urlFotoKamera;
  tampilkanBlokKamera(false);
});

el.btnUlangi.addEventListener("click", async () => {
  lepasFotoKamera();
  if (!(await nyalakanKamera())) tampilkanLayar("beranda");
});

el.btnBatalKamera.addEventListener("click", ulang);

el.btnPakai.addEventListener("click", () => {
  if (!blobKamera) return;
  const file = new File([blobKamera], "kamera.jpg", { type: "image/jpeg" });
  lepasFotoKamera();
  aturFoto(file);
  mulaiAnalisis();
});

window.addEventListener("pagehide", matikanKamera);
