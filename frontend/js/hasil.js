// Menampilkan hasil analisis (layar "hasil"). Semua teks dari API dipasang lewat textContent.

function buat(tag, kelas, teks) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined && teks !== null) e.textContent = teks;
  return e;
}

function judulDua(tipis, tebal) {
  const j = buat("h2", "judul2");
  j.append(buat("span", "tipis", tipis), " ", buat("span", "tebal", tebal));
  return j;
}

// Angka krom 3D untuk nomor langkah (hiasan; teks angka tetap ada di dalam svg).
function angkaKrom(n) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 60 60");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("angka-krom");
  const g = document.createElementNS(NS, "g");
  g.setAttribute("filter", "url(#bayangabu)");
  const lapis = [["#7E7E7E", "#7E7E7E", "8"], ["url(#gs)", "url(#gs)", "3"]];
  for (const [isi, garis, tebal] of lapis) {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", "30");
    t.setAttribute("y", "50");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-family", "Unbounded, sans-serif");
    t.setAttribute("font-weight", "900");
    t.setAttribute("font-size", "52");
    t.setAttribute("fill", isi);
    t.setAttribute("stroke", garis);
    t.setAttribute("stroke-width", tebal);
    t.setAttribute("stroke-linejoin", "round");
    t.textContent = String(n);
    g.append(t);
  }
  svg.append(g);
  return svg;
}

function persen(x) {
  return Math.round((Number(x) || 0) * 100);
}

function barProbabilitas(nama, nilai, utama) {
  const baris = buat("div", "bar-baris");
  baris.append(buat("span", "bar-nama", nama));
  const jalur = buat("div", "bar-jalur");
  const isi = buat("div", "bar-isi" + (utama ? " utama" : ""));
  isi.style.width = persen(nilai) + "%";
  jalur.append(isi);
  baris.append(jalur, buat("span", "bar-angka", persen(nilai) + "%"));
  return baris;
}

function kotakRingkasan(label, nama, hasil, varian) {
  const k = buat("div", "ringkasan " + varian);
  k.append(buat("span", "label", label), buat("span", "ringkasan-nama", nama));
  k.append(buat("span", "kecil redup", "yakin " + persen(hasil && hasil.keyakinan) + "%"));
  if (hasil && hasil.kurang_yakin) k.append(buat("span", "kecil kurang-yakin", "Kurang yakin"));
  return k;
}

function kartuProbabilitas(data) {
  const kartu = buat("div", "kartu kartu-hitam");
  const judul = buat("strong", "judul-kartu");
  judul.append(buat("span", "tipis", "Seberapa "), buat("span", "tebal", "yakin"), " modelnya");
  kartu.append(judul);
  const kelompok = [
    ["Jenis kulit", data.jenis_kulit, labelKulit],
    ["Bentuk wajah", data.bentuk_wajah, labelBentuk],
  ];
  for (const [judulKelompok, hasil, label] of kelompok) {
    kartu.append(buat("span", "label", judulKelompok));
    const pasangan = Object.entries((hasil && hasil.probabilitas) || {}).sort((a, b) => b[1] - a[1]);
    for (const [kelas, nilai] of pasangan) {
      kartu.append(barProbabilitas(label(kelas), nilai, hasil && kelas === hasil.label));
    }
  }
  kartu.append(buat("span", "kecil", "Keyakinan tinggi tidak menjamin benar. MUA tetap menilai langsung."));
  return kartu;
}

// Peta rias: gambar wajah sesuai bentuk + keterangan warna.
function bagianPeta(bentuk) {
  const wadah = buat("div", "bagian-peta");
  wadah.append(judulDua("Peta rias", "wajah " + labelBentuk(bentuk.label).toLowerCase()));
  const kartu = buat("div", "kartu kartu-peta");
  kartu.append(buatPetaWajah(bentuk.label));
  const kunci = buat("ul", "kunci-warna");
  [["highlight", "Highlight"], ["contour", "Contour"], ["blush", "Blush"]].forEach(([kelas, teks]) => {
    const li = buat("li");
    li.append(buat("span", "chip chip-" + kelas), teks);
    kunci.append(li);
  });
  kartu.append(kunci);
  wadah.append(kartu);
  return wadah;
}

function kartuRencana(rek) {
  const bagian = buat("div", "bagian-rencana");
  bagian.append(judulDua("Urutan", "rias"));
  const daftarLangkah = buat("div", "daftar-langkah");
  susunRencana(rek).forEach((langkah, i) => {
    const baris = buat("div", "kartu langkah");
    const no = buat("div", "langkah-no");
    no.append(angkaKrom(i + 1));
    no.setAttribute("aria-label", "Langkah " + (i + 1));
    no.setAttribute("role", "img");
    const isi = buat("div", "langkah-isi");
    const kepala = buat("div", "langkah-kepala");
    kepala.append(
      buat("strong", "", langkah.judul),
      buat("span", "tag-asal", langkah.asal === "kulit" ? "dari kulit" : "dari bentuk wajah"));
    const daftar = buat("ul");
    langkah.butir.forEach((b) => daftar.append(buat("li", "", b)));
    isi.append(kepala, daftar);
    baris.append(no, isi);
    daftarLangkah.append(baris);
  });
  bagian.append(daftarLangkah);
  const hindari = rek && rek.jenis_kulit && rek.jenis_kulit.hindari;
  if (Array.isArray(hindari) && hindari.length > 0) {
    bagian.append(buat("p", "kecil redup", "Hindari: " + hindari.join("; ")));
  }
  return bagian;
}

function bagianFoto(data, urlFoto) {
  const foto = buat("div", "foto-hasil");
  const gambar = buat("img");
  gambar.alt = "Foto Anda";
  foto.append(gambar);
  const kotak = buat("div", "kotak-wajah");
  kotak.hidden = true;
  foto.append(kotak);
  gambar.addEventListener("load", () => {
    const b = data.wajah && data.wajah.kotak;
    if (!b || !gambar.naturalWidth) return;
    const [x, y, w, h] = b;
    const kiri = Math.max(x, 0), atas = Math.max(y, 0);
    const lebar = Math.min(x + w, gambar.naturalWidth) - kiri;
    const tinggi = Math.min(y + h, gambar.naturalHeight) - atas;
    if (lebar <= 0 || tinggi <= 0) return;
    kotak.style.left = (kiri / gambar.naturalWidth) * 100 + "%";
    kotak.style.top = (atas / gambar.naturalHeight) * 100 + "%";
    kotak.style.width = (lebar / gambar.naturalWidth) * 100 + "%";
    kotak.style.height = (tinggi / gambar.naturalHeight) * 100 + "%";
    kotak.hidden = false;
  });
  gambar.src = urlFoto;
  return foto;
}

// Isi #isi-hasil dengan hasil analisis. data = JSON dari /analisis, urlFoto = URL foto lokal.
function renderHasil(data, urlFoto) {
  const wadah = document.getElementById("isi-hasil");
  wadah.replaceChildren();
  const kulit = data.jenis_kulit || {};
  const bentuk = data.bentuk_wajah || {};

  const kepala = buat("div", "hasil-kepala");
  kepala.append(bagianFoto(data, urlFoto), judulDua("Hasil", "untukmu"));
  wadah.append(kepala);

  const ringkasan = buat("div", "ringkasan-baris");
  ringkasan.append(
    kotakRingkasan("Jenis kulit", labelKulit(kulit.label), kulit, "ringkasan-pink"),
    kotakRingkasan("Bentuk wajah", labelBentuk(bentuk.label), bentuk, "ringkasan-hitam"));
  wadah.append(ringkasan);

  const rek = data.rekomendasi || {};
  if (rek.status) wadah.append(buat("div", "banner-draf", rek.status));

  const peringatan = Array.isArray(data.peringatan) ? data.peringatan : [];
  if (peringatan.length > 0) {
    const daftar = buat("ul", "peringatan");
    daftar.setAttribute("aria-label", "Peringatan");
    peringatan.forEach((p) => daftar.append(buat("li", "", p)));
    wadah.append(daftar);
  }

  wadah.append(bagianPeta(bentuk), kartuRencana(rek), kartuProbabilitas(data));
}
