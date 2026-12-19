// Mengubah data rekomendasi dari API menjadi langkah "Rencana rias". Murni, tanpa DOM.

const LABEL_KULIT = { dry: "Kering", normal: "Normal", oily: "Berminyak" };
const LABEL_BENTUK = { Heart: "Hati", Oblong: "Panjang", Oval: "Oval", Round: "Bulat", Square: "Persegi" };

function labelKulit(k) {
  return LABEL_KULIT[k] || String(k);
}

function labelBentuk(b) {
  return LABEL_BENTUK[b] || String(b);
}

// [judul langkah, asal, bagian di rekomendasi, [[kolom, awalan butir], ...]]
const LANGKAH = [
  ["Persiapan kulit", "kulit", "jenis_kulit", [["persiapan_kulit", ""]]],
  ["Base", "kulit", "jenis_kulit", [
    ["primer", "Primer: "], ["foundation", "Foundation: "], ["bedak", "Bedak: "], ["setting", "Setting spray: "],
  ]],
  ["Contour dan highlight", "bentuk", "bentuk_wajah", [["contour", "Contour: "], ["highlight", "Highlight: "]]],
  ["Blush", "bentuk", "bentuk_wajah", [["blush", ""]]],
  ["Alis", "bentuk", "bentuk_wajah", [["alis", ""]]],
];

function ambilButir(bagian, kolom, awalan) {
  const nilai = bagian ? bagian[kolom] : null;
  const daftar = Array.isArray(nilai) ? nilai : [nilai];
  return daftar
    .filter((t) => typeof t === "string" && t.trim() !== "")
    .map((t) => awalan + t);
}

// Kolom yang tidak ada dilewati; langkah tanpa butir tidak dikembalikan.
function susunRencana(rek) {
  const hasil = [];
  for (const [judul, asal, bagianNama, kolomKolom] of LANGKAH) {
    const bagian = rek ? rek[bagianNama] : null;
    const butir = [];
    for (const [kolom, awalan] of kolomKolom) butir.push(...ambilButir(bagian, kolom, awalan));
    if (butir.length > 0) hasil.push({ judul, asal, butir });
  }
  return hasil;
}

if (typeof module !== "undefined") module.exports = { labelKulit, labelBentuk, susunRencana };
