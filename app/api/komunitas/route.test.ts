import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

/**
 * Yang dijaga di sini adalah kesesuaian aturan server dengan isian di
 * components/HubungiCommunityForm.tsx. Form itu yang terpanjang di situs ini,
 * dua belas isian, jadi juga yang paling banyak titik lesetnya — dan
 * ketidaksesuaian seperti itu tidak membuat apa pun gagal saat build: pengaju
 * baru menemukannya saat submitnya ditolak padahal browser sudah
 * meloloskannya.
 *
 * Sebelumnya berkas ini cuma memuat tiga tes penolakan dan tidak satu pun jalur
 * sukses, sehingga aturan yang kelewat ketat tidak akan tertangkap di mana pun.
 * Jalur suksesnya butuh fetch yang dipalsukan, kalau tidak tesnya benar-benar
 * menembak jaringan.
 *
 * Lihat catatan di app/api/pesan/route.test.ts soal urutan env dan import.
 */
process.env.COMMUNITY_SCRIPT_URL ??= "https://script.google.test/exec";

const routeModule = import("./route");

const realFetch = globalThis.fetch;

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
    communityName: "Komunitas Literasi Tegal",
    social: "@literasitegal",
    domicile: "Tegal",
    members: "120",
    category: "Literasi",
    picName: "Rina Prasetya",
    phone: "+6281234567890",
    activity: "Diskusi buku bulanan bersama penulis lokal.",
    participants: "40",
    collabType: "Sponsorship tempat",
    concept: "Diskusi santai di rooftop dengan sesi tanya jawab.",
    ...overrides,
  };
  for (const [field, value] of Object.entries(fields)) form.set(field, value);

  const { POST } = await routeModule;
  return POST(
    new Request("https://kalihcoffee.com/api/komunitas", {
      method: "POST",
      headers: { host: "kalihcoffee.com" },
      body: form,
    })
  );
}

describe("POST /api/komunitas", () => {
  it("menerima pengajuan yang lengkap dan sah", async () => {
    const response = await post();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    // Tanpa cookie ini pengirimnya dilempar balik ke form dari halaman
    // terima kasih, padahal datanya sudah tersimpan.
    assert.match(response.headers.get("set-cookie") ?? "", /form-submitted=1; Path=\/terima-kasih\/komunitas;/);
  });

  it("menerima pengajuan tanpa rencana tanggal kegiatan", async () => {
    // Satu-satunya isian yang tidak bertanda wajib di formnya.
    assert.equal((await post()).status, 200);
  });

  it("menerima rencana tanggal kegiatan yang diisi", async () => {
    assert.equal((await post({ eventDate: "2026-11-20" })).status, 200);
  });

  it("menerima kedua textarea pada panjang maksimum formnya", async () => {
    // Keduanya memakai maxLength={1000} di HubungiCommunityForm.tsx. Kalau
    // batas di route dipotong, pengaju yang menulis panjang ditolak tanpa tahu
    // isian mana yang salah.
    const seribu = "a".repeat(1000);
    assert.equal((await post({ activity: seribu, concept: seribu })).status, 200);
  });

  it("menerima jumlah anggota dan peserta pada batas atas formnya", async () => {
    // Input number-nya memakai max={100000}. Pola di route harus meloloskan
    // angka itu apa adanya.
    assert.equal((await post({ members: "100000", participants: "100000" })).status, 200);
  });

  it("menerima isian pilihan pada panjang maksimumnya", async () => {
    // Kategori dan bentuk kolaborasi bisa jadi teks bebas saat pengaju memilih
    // "Lainnya", dan isian bantunya dibatasi 60 karakter di komponennya.
    const enamPuluh = "K".repeat(60);
    assert.equal(
      (await post({ category: enamPuluh, collabType: enamPuluh, domicile: enamPuluh })).status,
      200
    );
  });

  it("menolak jumlah anggota nol", async () => {
    // Input di HubungiCommunityForm.tsx memakai min={1}; batas itu ikut berlaku
    // di server karena atribut min tidak menahan POST langsung.
    assert.equal((await post({ members: "0" })).status, 400);
  });

  it("menolak jumlah peserta yang ditulis dengan nol di depan", async () => {
    assert.equal((await post({ participants: "000040" })).status, 400);
  });

  it("menolak nomor WhatsApp PIC yang bukan nomor Indonesia", async () => {
    assert.equal((await post({ phone: "0812-3456-7890" })).status, 400);
  });

  it("menolak rencana kegiatan yang lebih pendek dari minimum formnya", async () => {
    // textarea-nya memakai minLength={10}.
    assert.equal((await post({ activity: "singkat" })).status, 400);
  });

  it("menolak tanggal yang bukan format ISO", async () => {
    assert.equal((await post({ eventDate: "20/11/2026" })).status, 400);
  });
});
