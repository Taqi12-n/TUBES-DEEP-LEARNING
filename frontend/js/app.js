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
};

let fotoTerpilih = null;
let urlPratinjau = null;
let sedangKirim = false;
window.hasilTerakhir = null;

function tampilkanLayar(nama) {
  document.querySelectorAll("[data-layar]").forEach((s) => {
    s.hidden = s.dataset.layar !== nama;
  });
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

function ulang() {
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

el.btnAnalisis.addEventListener("click", async () => {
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
});

document.querySelectorAll('[data-aksi="ulang"]').forEach((b) => b.addEventListener("click", ulang));
