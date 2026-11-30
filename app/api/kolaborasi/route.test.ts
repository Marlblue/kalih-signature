import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

/**
 * Route ini satu-satunya jalur form yang belum punya tes tingkat route, dan
 * justru yang aturannya paling banyak memuat pola buatan tangan: `username` dan
 * `followers` tidak dipakai di mana pun selain di sini, jadi tidak ada tes lain
 * yang ikut menahannya.
 *
 * Yang paling perlu dijaga adalah kesesuaian pola server dengan atribut
 * `pattern` di HubungiCollaborationForm.tsx. Keduanya pernah tidak sinkron soal
 * huruf besar-kecil pada satuan follower (lihat komentar di komponennya), dan
 * ketidaksesuaian seperti itu tidak membuat apa pun gagal: pengunjung hanya
 * ditolak di server padahal browser sudah meloloskannya.
 *
 * URL script diisi sebelum route-nya dimuat karena lib/forms/env.ts membaca
 * process.env sekali saat modul dimuat.
 */
process.env.COLLAB_SCRIPT_URL ??= "https://script.google.test/exec";

const routeModule = import("./route");

const ENDPOINT = "https://kalihcoffee.com/api/kolaborasi";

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
    name: "Rina Prasetya",
    phone: "+6282328080354",
    platform: "Instagram",
    username: "@rinapras",
    followers: "50k",
    domicile: "Tegal",
    message: "Saya ingin mengajukan kolaborasi konten di Kalih Signature.",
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

describe("POST /api/kolaborasi", () => {
  it("menerima pengajuan yang lengkap dan sah", async () => {
    const response = await post();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    // Tanpa cookie ini pengirimnya dilempar balik ke form dari halaman
    // terima kasih, padahal datanya sudah tersimpan.
    assert.match(response.headers.get("set-cookie") ?? "", /form-submitted=1; Path=\/terima-kasih\/kolaborasi-kol;/);
  });

  describe("followers", () => {
    // Bentuk-bentuk yang dilewatkan atribut pattern di komponennya. Kalau salah
    // satu ditolak di sini, pengunjung yang mengetiknya lolos di browser lalu
    // ditolak server tanpa penjelasan yang berguna.
    for (const nilai of ["1200", "50k", "50K", "1.2jt", "1,2JT", "12 rb", "3m"]) {
      it(`menerima "${nilai}"`, async () => {
        assert.equal((await post({ followers: nilai })).status, 200);
      });
    }

    for (const nilai of ["banyak", "50k+", "-5", "50 ribu"]) {
      it(`menolak "${nilai}"`, async () => {
        assert.equal((await post({ followers: nilai })).status, 400);
      });
    }
  });

  describe("username", () => {
    it("menerima handle yang sudah berprefix @ dari client", async () => {
      assert.equal((await post({ username: "@rina.pras_01" })).status, 200);
    });

    it("menolak handle tanpa prefix @, karena client selalu menempelkannya", async () => {
      assert.equal((await post({ username: "rinapras" })).status, 400);
    });

    it("menolak spasi dan karakter di luar huruf, angka, titik, garis bawah", async () => {
      assert.equal((await post({ username: "@rina pras" })).status, 400);
      assert.equal((await post({ username: "@rina/pras" })).status, 400);
    });

    it("menolak handle yang terlalu pendek", async () => {
      assert.equal((await post({ username: "@r" })).status, 400);
    });
  });

  it("menolak nomor WhatsApp yang belum berprefix +62", async () => {
    assert.equal((await post({ phone: "082328080354" })).status, 400);
  });

  it("menolak nama yang mengandung angka", async () => {
    assert.equal((await post({ name: "Rina 123" })).status, 400);
  });

  it("membalas seolah berhasil untuk submit yang terjaring honeypot", async () => {
    const response = await post({ website: "https://spam.example" });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  });

  it("memutus body besar yang tidak mengumumkan ukurannya", async () => {
    // Body berupa stream tidak punya Content-Length, jadi permintaan ini lolos
    // dari pemeriksaan header dan hanya bisa ditahan oleh penghitung byte di
    // jalur streamnya. Inilah kasus yang dulu tidak tertahan sama sekali:
    // rate limit yang disebut sebagai penahannya baru berjalan setelah seluruh
    // body ditampung di memori.
    const potongan = new TextEncoder().encode("x".repeat(16 * 1024));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        // 128 KB, dua kali lipat batasnya.
        for (let i = 0; i < 8; i++) controller.enqueue(potongan);
        controller.close();
      },
    });

    const { POST } = await routeModule;
    const response = await POST(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          host: "kalihcoffee.com",
          "content-type": "application/x-www-form-urlencoded",
        },
        body,
        duplex: "half",
      } as RequestInit & { duplex: "half" })
    );

    // Statusnya sekarang 413, bukan 400. Sebelumnya semua kegagalan membaca
    // body dijawab 400, sehingga status saja tidak membedakan "streamnya
    // diputus" dari "body-nya terbaca utuh lalu ditolak karena field-nya tidak
    // lengkap" — yang kedua justru berarti batas ukurannya tidak bekerja — dan
    // pesannyalah yang memisahkan keduanya. Sejak readFormSubmission menandai
    // sendiri sebab kegagalannya, statusnya yang membedakan; pesannya tetap
    // diperiksa karena 413 juga dipakai gerbang Content-Length di atasnya.
    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), {
      ok: false,
      error: "Data yang dikirim terlalu besar.",
    });
  });
});
