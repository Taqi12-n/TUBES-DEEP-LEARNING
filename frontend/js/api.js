// Panggilan ke API. Foto hanya dikirim ke /analisis dan tidak disimpan di sisi mana pun.

class GalatAPI extends Error {
  constructor(pesan, status) {
    super(pesan);
    this.name = "GalatAPI";
    this.status = status;
  }
}

// Kirim foto (Blob atau File). Mengembalikan JSON hasil analisis, atau melempar GalatAPI.
async function analisis(foto) {
  const form = new FormData();
  form.append("file", foto, foto.name || "foto.jpg");

  let resp;
  try {
    resp = await fetch(`${window.KONFIG.API_BASE}/analisis`, { method: "POST", body: form });
  } catch (e) {
    throw new GalatAPI("Tidak dapat terhubung ke server. Pastikan server berjalan.", 0);
  }

  let data = null;
  try {
    data = await resp.json();
  } catch (e) {
    data = null;
  }
  if (!resp.ok) {
    const pesan = data && typeof data.detail === "string"
      ? data.detail
      : "Terjadi kesalahan pada server. Coba lagi.";
    throw new GalatAPI(pesan, resp.status);
  }
  return data;
}
