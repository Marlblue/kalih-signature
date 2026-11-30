import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { OTHER_OPTION } from "@/lib/forms/options";
import { EVENT_TYPES, OTHER_MAX_LENGTH, VENDOR_TYPES } from "@/lib/forms/vendor-options";

/**
 * Yang dijaga di sini adalah kesesuaian aturan server dengan isian di
 * components/VendorForm.tsx. Ketidaksesuaian seperti itu tidak membuat apa pun
 * gagal saat build: pendaftar baru menemukannya saat submitnya ditolak server
 * padahal browser sudah meloloskannya.
 *
 * Perhatian khusus pada dua isian yang datang dari sekumpulan checkbox
 * (vendorType dan eventTypes): keduanya sampai ke server sebagai satu teks
 * berpemisah koma hasil penggabungan di client, jadi panjangnya bisa jauh lebih
 * besar dari isian pilihan biasa.
 *
 * Daftar opsinya diimpor, bukan disalin ke berkas ini seperti sebelumnya.
 * Salinan membuat tes ini membandingkan batas di route dengan tulisannya
 * sendiri: menambah satu opsi panjang di komponen tetap lolos di sini sambil
 * menolak pendaftar yang mencentang semuanya di produksi.
 *
 * URL script diisi sebelum route-nya dimuat karena lib/forms/env.ts membaca
 * process.env sekali saat modul dimuat; modulnya di-import dinamis supaya
 * urutan itu terjaga.
 */
process.env.VENDOR_SCRIPT_URL ??= "https://script.google.test/exec";

const routeModule = import("./route");

const ENDPOINT = "https://kalihcoffee.com/api/vendor";

const realFetch = globalThis.fetch;

// Dipasang ulang tiap tes, bukan sekali di tingkat modul: tanpa itu tes yang
// menempuh jalur sukses akan benar-benar menembak jaringan.
beforeEach(() => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

async function post(overrides: Record<string, string> = {}): Promise<Response> {
  const form = new FormData();
  const fields: Record<string, string> = {
    picName: "Ratna Wijaya",
    businessName: "Dapur Ratna Catering",
    phone: "+6281234567890",
    social: "@dapurratna",
    domicile: "Kabupaten Tegal",
    vendorType: "Catering, Event Equipment / Rental",
    eventTypes: "Wedding, Engagement / Lamaran",
    portfolio: "https://instagram.com/dapurratna",
    experience: "3-5 tahun",
    collabType: "Venue partnership",
    offer: "Paket prasmanan dan gubugan untuk acara lamaran hingga 200 tamu.",
    ...overrides,
  };
  for (const [field, value] of Object.entries(fields)) form.set(field, value);

  const { POST } = await routeModule;
  return POST(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { host: "kalihcoffee.com" },
      body: form,
    })
  );
}

/**
 * Nilai gabungan terpanjang untuk satu kelompok checkbox, disusun dengan aturan
 * yang sama seperti joinSelection di components/VendorForm.tsx.
 */
function longestSelection(options: readonly string[]): string {
  return options
    .map((option) => (option === OTHER_OPTION ? "x".repeat(OTHER_MAX_LENGTH) : option))
    .join(", ");
}

describe("POST /api/vendor", () => {
  it("menerima pendaftaran yang lengkap dan sah", async () => {
    const response = await post();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    // Tanpa cookie ini pengirimnya dilempar balik ke form dari halaman
    // terima kasih, padahal datanya sudah tersimpan.
    assert.match(response.headers.get("set-cookie") ?? "", /form-submitted=1; Path=\/terima-kasih\/vendor;/);
  });

  it("menerima pendaftaran tanpa ketiga isian opsional", async () => {
    // Lama usaha, bentuk kolaborasi, dan cerita peluang kolaborasi tidak
    // bertanda wajib di formnya, jadi ketiganya harus boleh kosong.
    const response = await post({ experience: "", collabType: "", offer: "" });
    assert.equal(response.status, 200);
  });

  it("menerima cerita peluang kolaborasi yang cuma sepatah dua kata", async () => {
    // Sengaja tanpa minLength: kolom opsional yang diisi seadanya tidak pantas
    // menggagalkan seluruh formulir.
    assert.equal((await post({ offer: "Belum ada" })).status, 200);
  });

  it("menerima seluruh jenis vendor dicentang sekaligus", async () => {
    // Nilai terpanjang yang mungkin benar-benar dikirim komponennya: semua opsi
    // dicentang, dengan "Lainnya" sudah ditukar isian bebasnya yang penuh.
    // Kalau batas di route meleset dari daftar ini, pendaftar yang mencentang
    // semuanya ditolak tanpa tahu isian mana yang salah.
    assert.equal((await post({ vendorType: longestSelection(VENDOR_TYPES) })).status, 200);
  });

  it("menerima seluruh jenis event dicentang sekaligus", async () => {
    assert.equal((await post({ eventTypes: longestSelection(EVENT_TYPES) })).status, 200);
  });

  it("menolak pendaftaran tanpa jenis vendor", async () => {
    // Kelompok checkbox tidak bisa diwajibkan lewat atribut `required`, jadi
    // gerbang sebenarnya ada di sini, bukan di pemeriksaan client.
    assert.equal((await post({ vendorType: "" })).status, 400);
  });

  it("menolak pendaftaran tanpa jenis event", async () => {
    assert.equal((await post({ eventTypes: "" })).status, 400);
  });

  it("menolak pendaftaran tanpa portfolio", async () => {
    assert.equal((await post({ portfolio: "" })).status, 400);
  });

  it("menolak nomor WhatsApp yang bukan nomor Indonesia", async () => {
    assert.equal((await post({ phone: "0812-3456-7890" })).status, 400);
  });

  it("menolak submit yang dipicu dari situs lain", async () => {
    const form = new FormData();
    form.set("businessName", "Dapur Ratna Catering");

    const { POST } = await routeModule;
    const response = await POST(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { host: "kalihcoffee.com", origin: "https://situs-lain.test" },
        body: form,
      })
    );

    assert.equal(response.status, 403);
  });
});
