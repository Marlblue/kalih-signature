import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

/**
 * Yang diuji di sini terutama satu kondisi: cookie penanda submit berhasil
 * hanya boleh terpasang untuk pendaftaran yang benar-benar tersimpan.
 *
 * Jalur honeypot sengaja membalas 200 ok:true supaya bot tidak belajar bahwa
 * jebakannya ketahuan, jadi status 200 saja tidak cukup untuk membedakannya
 * dari pendaftaran sungguhan. Kalau pembedanya hilang, bot ikut mendapat akses
 * ke /hubungi/legal-clinic/terima-kasih; kalau kebalikannya yang rusak,
 * pendaftar sah justru dilempar balik ke form padahal datanya sudah masuk.
 *
 * URL script diisi sebelum route-nya dimuat, dengan alasan yang sama seperti di
 * app/api/pesan/route.test.ts: lib/forms/env.ts membaca process.env sekali saat
 * modul dimuat.
 */
process.env.LEGAL_CLINIC_SCRIPT_URL ??= "https://script.google.test/exec";

const realFetch = globalThis.fetch;

const routeModule = import("./route");

const ENDPOINT = "https://kalihcoffee.com/api/legal-clinic";
const COOKIE = "legal-clinic-submitted";

/**
 * Stub dipasang ulang sebelum tiap tes, bukan sekali saja di tingkat modul.
 * Sebelumnya `afterEach` mengembalikan fetch asli setelah tes pertama, jadi
 * berkas ini lulus cuma karena satu-satunya tes yang menempuh jalur sukses
 * kebetulan yang paling atas: tes baru yang ditaruh sesudahnya akan benar-benar
 * mengirim permintaan HTTP ke URL palsu di atas, dan gagalnya muncul sebagai
 * timeout jaringan yang membingungkan di CI, bukan sebagai kesalahan penulisan
 * tes.
 */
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

function pendaftaran(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    name: "Rina Prasetya",
    phone: "+6282328080354",
    domicile: "Tegal",
    category: "Hukum Perdata",
    message: "Saya ingin konsultasi soal sengketa tanah warisan.",
    consent: "Ya",
    ...overrides,
  };
  for (const [field, value] of Object.entries(fields)) form.set(field, value);
  return form;
}

async function post(body: FormData, headers: Record<string, string> = {}): Promise<Response> {
  const { POST } = await routeModule;
  return POST(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { host: "kalihcoffee.com", ...headers },
      body,
    })
  );
}

describe("POST /api/legal-clinic", () => {
  it("memasang cookie penanda untuk pendaftaran yang tersimpan", async () => {
    const response = await post(pendaftaran());
    assert.equal(response.status, 200);
    const setCookie = response.headers.get("set-cookie") ?? "";
    assert.match(setCookie, new RegExp(`${COOKIE}=1`));
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Path=\/hubungi\/legal-clinic/);
  });

  it("tidak memasang cookie untuk submit yang terjaring honeypot", async () => {
    const form = pendaftaran();
    form.set("website", "https://spam.example");
    const response = await post(form);
    // Tetap 200 ok:true, tapi tanpa cookie: bot tidak boleh sampai ke halaman
    // terima kasih.
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.equal(response.headers.get("set-cookie"), null);
  });

  it("tidak memasang cookie saat isiannya ditolak validasi server", async () => {
    const response = await post(pendaftaran({ phone: "08123" }));
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("set-cookie"), null);
  });

  it("menolak pendaftaran tanpa persetujuan ketentuan", async () => {
    const response = await post(pendaftaran({ consent: "Tidak" }));
    assert.equal(response.status, 400);
  });

  it("menolak submit yang dipicu dari situs lain", async () => {
    const response = await post(pendaftaran(), { origin: "https://situs-asing.example" });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("set-cookie"), null);
  });

  it("menolak body yang melewati batas ukuran sebelum sempat diurai", async () => {
    const { POST } = await routeModule;
    const response = await POST(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          host: "kalihcoffee.com",
          "content-type": "application/x-www-form-urlencoded",
          "content-length": String(10 * 1024 * 1024),
        },
        body: "name=Rina",
      })
    );
    assert.equal(response.status, 413);
  });
});
