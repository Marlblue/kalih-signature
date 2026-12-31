import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { PER_FORM } from "@/lib/forms/rate-limit";

/**
 * Tes tingkat route, bukan tingkat fungsi: lib/forms/*.test.ts sudah menguji
 * validasi, rate limit, dan gerbang origin satu per satu, tapi tidak ada yang
 * menahan kalau urutan pemanggilannya di route berubah — misalnya cek origin
 * pindah ke belakang parsing form, atau jenis form yang tidak dikenal berhenti
 * ditolak. Yang diuji di sini hanya jalur penolakan, jadi tidak ada permintaan
 * ke Apps Script yang benar-benar berangkat.
 *
 * URL script diisi sebelum route-nya dimuat karena lib/forms/env.ts membaca
 * process.env sekali saat modul dimuat; tanpa itu handler membalas 500 "belum
 * siap" sebelum sampai ke validasi. Modulnya di-import dinamis (bukan `import`
 * biasa di baris atas) supaya urutan itu terjaga: pernyataan import selalu
 * dijalankan lebih dulu dari kode apa pun di berkas ini.
 */
process.env.PESAN_SCRIPT_URL ??= "https://script.google.test/exec";

const routeModule = import("./route");

const ENDPOINT = "https://kalihcoffee.com/api/pesan";

function kontakForm(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    formType: "kontak",
    name: "Rina Prasetya",
    phone: "081234567890",
    subject: "Reservasi meeting room",
    message: "Halo, saya ingin menanyakan ketersediaan meeting room akhir pekan ini.",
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

describe("POST /api/pesan", () => {
  it("menolak submit yang dipicu dari situs lain", async () => {
    const response = await post(kontakForm(), { origin: "https://situs-asing.example" });
    assert.equal(response.status, 403);
  });

  it("menolak jenis form yang tidak dikenali", async () => {
    // Kuncinya harus cocok dengan FORM_TYPES di scripts/apps-script/pesan-form.gs;
    // yang tidak terdaftar berhenti di sini, bukan di Apps Script.
    const response = await post(kontakForm({ formType: "promo" }));
    assert.equal(response.status, 400);
  });

  it("menolak isian yang tidak lolos aturan server", async () => {
    const response = await post(kontakForm({ message: "halo" }));
    assert.equal(response.status, 400);
  });

  it("membalas seolah berhasil untuk submit yang terjaring honeypot", async () => {
    // Sengaja 200 tanpa meneruskan apa pun, supaya bot tidak belajar bahwa
    // jebakannya ketahuan.
    const form = kontakForm();
    form.set("website", "https://spam.example");
    const response = await post(form);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  });
});

/**
 * Apa yang benar-benar sampai ke Apps Script untuk submit yang sah.
 *
 * Normalisasi nomor dan penanda kiriman sama-sama tidak terlihat di layar mana
 * pun: nomor yang tersimpan tanpa nol di depan baru ketahuan saat tim mencoba
 * menghubunginya, dan penanda yang tidak ikut terkirim baru ketahuan sebagai
 * baris ganda di Sheet. Jadi yang diperiksa isi body yang diteruskan.
 */
describe("POST /api/pesan, isi yang diteruskan", () => {
  const realFetch = globalThis.fetch;
  let forwarded: URLSearchParams | null = null;

  beforeEach(() => {
    forwarded = null;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      forwarded = new URLSearchParams(String(init.body));
      return new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("menormalkan nomor telepon ke +62 supaya nol di depannya tidak dibuang Sheets", async () => {
    const response = await post(kontakForm({ phone: "0812-3456-7890" }));
    assert.equal(response.status, 200);
    assert.equal(forwarded?.get("phone"), "+6281234567890");
  });

  it("meneruskan submissionId yang bentuknya sah", async () => {
    const id = "3f2c1a9e-8b7d-4c6e-9a5f-1b2c3d4e5f60";
    await post(kontakForm({ submissionId: id }));
    assert.equal(forwarded?.get("submissionId"), id);
  });

  it("meneruskan UTM dan click id yang sah bersama isiannya", async () => {
    const response = await post(kontakForm({ utm_source: "google", gclid: "Cj0KCQ-abc_123" }));
    assert.equal(response.status, 200);
    assert.equal(forwarded?.get("utm_source"), "google");
    assert.equal(forwarded?.get("gclid"), "Cj0KCQ-abc_123");
  });

  it("membuang atribusi yang bentuknya tidak sah dan field asing, tanpa menolak submit-nya", async () => {
    // Lead tetap lebih penting dari atribusinya, dan hanya nama yang dikenal
    // yang boleh sampai ke Apps Script.
    const response = await post(
      kontakForm({ utm_campaign: "a".repeat(201), fbclid: "x\ny", utm_lain: "tidak-dikenal" })
    );
    assert.equal(response.status, 200);
    assert.equal(forwarded?.get("utm_campaign"), null);
    assert.equal(forwarded?.get("fbclid"), null);
    assert.equal(forwarded?.get("utm_lain"), null);
  });

  it("memberi tahu grup tim soal lead baru tanpa membawa isian pengunjung", async () => {
    // Nama, nomor, dan pesan pengunjung tidak boleh keluar ke Telegram. Yang
    // boleh cuma jenis form dan sumber kampanyenya (lihat lib/ops-alert.ts).
    const webhookBodies: string[] = [];
    const appsScriptFetch = globalThis.fetch;
    process.env.OPS_ALERT_WEBHOOK_URL = "https://hooks.example.test/kalih";
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      if (String(url).startsWith("https://hooks.example.test")) {
        webhookBodies.push(String(init.body));
        return new Response(null, { status: 200 });
      }
      return appsScriptFetch(url, init);
    }) as unknown as typeof fetch;
    try {
      const response = await post(
        kontakForm({ name: "Rina Prasetya", phone: "081234567890", utm_source: "meta" })
      );
      assert.equal(response.status, 200);
      assert.equal(webhookBodies.length, 1);
      assert.match(webhookBodies[0], /Pesan kontak/);
      assert.match(webhookBodies[0], /meta/);
      assert.doesNotMatch(webhookBodies[0], /Rina|81234567890|meeting room/);
    } finally {
      delete process.env.OPS_ALERT_WEBHOOK_URL;
    }
  });

  it("membuang submissionId yang bentuknya asing tanpa menolak submit-nya", async () => {
    // Tab yang dibuka sebelum deploy tidak mengirim penanda sama sekali, dan
    // yang bentuknya asing tidak boleh ikut sampai ke kunci cache Apps Script.
    const response = await post(kontakForm({ submissionId: "bukan-uuid" }));
    assert.equal(response.status, 200);
    assert.equal(forwarded?.get("submissionId"), null);
  });

  it("menolak inquiry event untuk tanggal yang sudah lewat", async () => {
    const form = new FormData();
    const fields: Record<string, string> = {
      formType: "event",
      name: "Rina Prasetya",
      phone: "081234567890",
      eventType: "Birthday Celebration",
      date: "2020-01-01",
      details: "Perayaan ulang tahun untuk dua puluh orang di rooftop.",
    };
    for (const [field, value] of Object.entries(fields)) form.set(field, value);

    const response = await post(form);
    assert.equal(response.status, 400);
    assert.equal(forwarded, null);
  });
});

/**
 * Cookie penanda untuk halaman /terima-kasih/<form>.
 *
 * Yang paling mudah rusak adalah pemetaan formType ke slug halaman: keduanya
 * daftar terpisah di route.ts, dan formType baru yang cuma ditambahkan di
 * RULES_BY_FORM_TYPE akan tersimpan dengan benar tapi pengirimnya dilempar
 * balik ke form. Jadi semua formType diuji satu per satu, bukan cuma kontak.
 */
describe("POST /api/pesan, cookie halaman terima kasih", () => {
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

  function formOf(fields: Record<string, string>): FormData {
    const form = new FormData();
    for (const [field, value] of Object.entries(fields)) form.set(field, value);
    return form;
  }

  const nextYear = new Date().getFullYear() + 1;
  const CASES: [string, FormData, string][] = [
    ["kontak", kontakForm(), "/terima-kasih/kontak"],
    [
      "event",
      formOf({
        formType: "event",
        name: "Rina Prasetya",
        phone: "081234567890",
        eventType: "Birthday Celebration",
        date: `${nextYear}-06-01`,
        details: "Perayaan ulang tahun untuk dua puluh orang di rooftop.",
      }),
      "/terima-kasih/event",
    ],
    [
      "pesan-antar",
      formOf({
        formType: "pesan-antar",
        name: "Rina Prasetya",
        phone: "+6281234567890",
        address: "Jl. Contoh No. 1, Kramat, Tegal",
        order: "2 Thai Tea, 1 Churros",
      }),
      "/terima-kasih/pesan-antar",
    ],
    [
      "kolaborasi",
      formOf({
        formType: "kolaborasi",
        name: "Rina Prasetya",
        email: "rina@example.com",
        interest: "Community",
        message: "Kami ingin mengadakan workshop bulanan di Kalih Signature.",
      }),
      "/terima-kasih/kolaborasi-homepage",
    ],
    [
      "newsletter",
      formOf({ formType: "newsletter", email: "rina@example.com" }),
      "/terima-kasih/newsletter",
    ],
  ];

  for (const [formType, form, path] of CASES) {
    it(`memasang cookie untuk halaman terima kasih ${formType}`, async () => {
      const response = await post(form);
      assert.equal(response.status, 200);
      const setCookie = response.headers.get("set-cookie") ?? "";
      assert.match(setCookie, /form-submitted=1/);
      assert.match(setCookie, new RegExp(`Path=${path};`));
      assert.match(setCookie, /HttpOnly/);
      assert.match(setCookie, /SameSite=Lax/);
    });
  }

  it("tidak memasang cookie untuk submit yang terjaring honeypot", async () => {
    // Jawabannya tetap 200 ok:true, jadi cookie inilah satu-satunya yang
    // membedakannya dari kiriman sungguhan. Bot tidak boleh sampai ke halaman
    // terima kasih.
    const form = kontakForm();
    form.set("website", "https://spam.example");
    const response = await post(form, { "x-real-ip": "203.0.113.31" });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("set-cookie"), null);
  });

  it("tidak memasang cookie saat isiannya ditolak validasi server", async () => {
    const response = await post(kontakForm({ message: "halo" }));
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("set-cookie"), null);
  });
});

/**
 * Dua sifat jalur honeypot yang tidak dijaga apa pun sebelumnya.
 *
 * Keduanya keputusan yang sengaja diambil dan alasannya ditulis panjang di
 * lib/forms/handler.ts, tapi tidak satu pun tes yang gagal kalau keputusannya
 * dibalik lagi. Yang pertama paling halus: membalas ok:true adalah jawaban yang
 * benar untuk bot, dan justru karena itu tidak ada apa pun yang terlihat salah
 * kalau jalurnya diam-diam berhenti menghitung atau malah ikut menulis ke Sheet.
 *
 * Tiap tes memakai alamat sendiri karena hitungan rate limit disimpan di memori
 * modul dan hidup sepanjang proses tes ini.
 */
describe("POST /api/pesan, jalur honeypot", () => {
  const realFetch = globalThis.fetch;
  let fetchCalls = 0;

  beforeEach(() => {
    fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  function botForm(): FormData {
    const form = kontakForm();
    form.set("website", "https://spam.example");
    return form;
  }

  it("tidak meneruskan apa pun ke Apps Script", async () => {
    // Tanpa fetch yang dipalsukan, tes ini lulus karena alasan yang salah:
    // permintaan ke host palsu di PESAN_SCRIPT_URL memang gagal sendiri, jadi
    // "tidak sampai ke Sheet" tidak pernah benar-benar diuji.
    const response = await post(botForm(), { "x-real-ip": "203.0.113.21" });

    assert.equal(response.status, 200);
    assert.equal(fetchCalls, 0);
  });

  it("tetap menghabiskan jatah rate limit seperti submit biasa", async () => {
    // Urutan di handleParsedForm: rate limit dulu, honeypot sesudahnya.
    // Sebelumnya terbalik, dan jalur honeypot langsung membalas ok:true tanpa
    // pernah ikut dihitung: satu bot yang mengisi field jebakan bisa memukul
    // endpoint ini tanpa batas apa pun. Membaliknya kembali tidak membuat apa
    // pun gagal sampai tes ini ada.
    const ip = "203.0.113.22";

    for (let attempt = 0; attempt < PER_FORM.max; attempt++) {
      assert.equal((await post(botForm(), { "x-real-ip": ip })).status, 200);
    }

    // Pengiriman yang sah sesudahnya, dari alamat yang sama: jatahnya sudah
    // habis dipakai kiriman bot di atas.
    const response = await post(kontakForm(), { "x-real-ip": ip });
    assert.equal(response.status, 429);
    assert.equal(fetchCalls, 0);
  });
});
