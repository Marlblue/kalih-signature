import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST } from "./route";
import { PER_CSP_GLOBAL, PER_CSP_REPORT } from "@/lib/forms/rate-limit";

/**
 * Endpoint ini satu-satunya di app/api yang menerima kiriman dari siapa pun
 * tanpa gerbang origin: yang memanggilnya browser atas nama halaman yang
 * melanggar, bukan kode situs ini, jadi tidak ada Origin yang layak
 * dibandingkan. Tiga sifatnya yang harus dijaga tidak terlihat dari bentuk
 * kodenya sama sekali:
 *
 * 1. Selalu membalas 204, apa pun yang dikirim. Galat yang bocor keluar memberi
 *    tahu pengirim iseng bahwa kiriman tertentu berhasil membuat sesuatu
 *    meleset di dalam.
 * 2. Satu laporan menghasilkan tepat satu baris log. Isi laporan sepenuhnya
 *    ditentukan pengirim, dan baris log dipisahkan baris baru, jadi nilai yang
 *    memuat "\n" bisa menyisipkan catatan palsu yang terbaca persis seperti log
 *    aplikasi sendiri.
 * 3. Ada langit-langit yang tidak bergantung header IP. Keluaran endpoint ini
 *    adalah log yang dipakai untuk memutuskan kapan CSP aman ditegakkan; log
 *    yang bisa dibanjiri membuat keputusan itu kehilangan dasarnya.
 */
const ENDPOINT = "https://kalihcoffee.com/api/csp-report";

/** Alamat berbeda per tes, supaya jatah per-IP satu tes tidak bocor ke tes lain. */
let nextIp = 0;
function freshIp(): string {
  nextIp += 1;
  return `203.0.113.${nextIp}`;
}

function post(body: string, headers: Record<string, string> = {}): Promise<Response> {
  return POST(new Request(ENDPOINT, { method: "POST", headers, body }));
}

/** Menjalankan sesuatu sambil menampung apa pun yang ditulis ke console.warn. */
async function capturingWarnings(run: () => Promise<void>): Promise<string[]> {
  const lines: string[] = [];
  const asli = console.warn;
  console.warn = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };

  try {
    await run();
  } finally {
    console.warn = asli;
  }

  return lines;
}

function legacyReport(violation: Record<string, string>): string {
  return JSON.stringify({ "csp-report": violation });
}

describe("POST /api/csp-report", () => {
  it("selalu membalas 204, termasuk untuk kiriman yang tidak masuk akal", async () => {
    const ip = freshIp();
    const kiriman = [
      legacyReport({ "violated-directive": "img-src", "blocked-uri": "https://asing.test/a.png" }),
      JSON.stringify([{ type: "csp-violation", body: { "effective-directive": "script-src" } }]),
      JSON.stringify({ "csp-report": null }),
      JSON.stringify([]),
      JSON.stringify("cuma string"),
      "{ bukan json sama sekali",
      "",
    ];

    await capturingWarnings(async () => {
      for (const body of kiriman) {
        const response = await post(body, { "x-real-ip": ip });
        assert.equal(response.status, 204, `kiriman "${body.slice(0, 20)}" seharusnya tetap 204`);
      }
    });
  });

  it("mencatat kedua format laporan yang beredar", async () => {
    // report-uri yang lama mengirim satu objek terbungkus "csp-report",
    // report-to yang menggantikannya mengirim larik. Dukungan browsernya masih
    // terbelah dan next.config.ts memasang dua-duanya, jadi keduanya harus
    // benar-benar sampai ke log.
    const lamaIp = freshIp();
    const baruIp = freshIp();

    const lama = await capturingWarnings(async () => {
      await post(
        legacyReport({
          "violated-directive": "img-src",
          "blocked-uri": "https://asing.test/a.png",
          "document-uri": "https://kalihcoffee.com/hubungi",
        }),
        { "x-real-ip": lamaIp }
      );
    });
    assert.equal(lama.length, 1);
    assert.match(lama[0], /img-src/);
    assert.match(lama[0], /asing\.test/);
    assert.match(lama[0], /\/hubungi/);

    const baru = await capturingWarnings(async () => {
      await post(
        JSON.stringify([
          { type: "csp-violation", body: { "effective-directive": "frame-src" } },
          // Jenis laporan lain (mis. deprecation) ikut lewat endpoint yang sama
          // dan tidak boleh ikut tercatat sebagai pelanggaran CSP.
          { type: "deprecation", body: { "effective-directive": "jangan-tercatat" } },
        ]),
        { "x-real-ip": baruIp }
      );
    });
    assert.equal(baru.length, 1);
    assert.match(baru[0], /frame-src/);
  });

  it("mendahulukan effective-directive atas violated-directive", async () => {
    const baris = await capturingWarnings(async () => {
      await post(
        legacyReport({
          "effective-directive": "script-src-elem",
          "violated-directive": "script-src",
        }),
        { "x-real-ip": freshIp() }
      );
    });

    assert.equal(baris.length, 1);
    assert.match(baris[0], /script-src-elem/);
  });

  it("tidak membiarkan isi laporan menyisipkan baris log palsu", async () => {
    // Ini inti forLog. Tanpa penggantian karakter kendali, nilai di bawah
    // menghasilkan baris kedua yang terbaca persis seperti catatan kegagalan
    // form sungguhan, cukup untuk memalsukan kejadian atau menenggelamkan jejak
    // percobaan lain di antaranya.
    const baris = await capturingWarnings(async () => {
      await post(
        legacyReport({
          "violated-directive": "img-src",
          "blocked-uri": "https://asing.test\n[legal-clinic] gagal meneruskan ke Apps Script",
          "document-uri": "https://kalihcoffee.com/\r\n[pesan:kontak] palsu",
        }),
        { "x-real-ip": freshIp() }
      );
    });

    assert.equal(baris.length, 1, "satu laporan harus tetap jadi satu panggilan log");
    assert.equal(baris[0].includes("\n"), false, "baris baru harus diganti, bukan diteruskan");
    assert.equal(baris[0].includes("\r"), false);
  });

  it("tidak melempar walau field-nya bukan string", async () => {
    // Tipe Violation cuma menggambarkan bentuk yang diharapkan; yang sampai ke
    // sini hasil JSON.parse atas kiriman siapa pun. Field berupa angka atau
    // objek akan membuat .replace melempar, dan lemparan di sini menjadikan
    // responsnya 500, padahal endpoint ini sengaja selalu 204.
    const ip = freshIp();
    const baris = await capturingWarnings(async () => {
      const response = await post(
        JSON.stringify({
          "csp-report": { "violated-directive": 42, "blocked-uri": { a: 1 }, "document-uri": null },
        }),
        { "x-real-ip": ip }
      );
      assert.equal(response.status, 204);
    });

    assert.equal(baris.length, 1);
  });

  it("memotong nilai yang sengaja dipanjangkan", async () => {
    // Yang dipotong adalah kiriman yang dipanjangkan supaya catatan lain
    // terdorong keluar dari layar orang yang sedang membaca log.
    const MAX_FIELD_CHARS = 200;
    const baris = await capturingWarnings(async () => {
      await post(
        legacyReport({ "violated-directive": "img-src", "blocked-uri": "x".repeat(5000) }),
        { "x-real-ip": freshIp() }
      );
    });

    assert.equal(baris.length, 1);
    assert.ok(
      baris[0].length < MAX_FIELD_CHARS * 4,
      "nilai panjang seharusnya sudah dipotong sebelum masuk log"
    );
  });

  it("menolak body kelewat besar tanpa mencatat apa pun", async () => {
    const ip = freshIp();
    const besar = legacyReport({ "violated-directive": "img-src", "blocked-uri": "x".repeat(40_000) });

    const baris = await capturingWarnings(async () => {
      // Content-Length yang jujur: ditolak sebelum satu byte pun dibaca.
      const jujur = await post(besar, {
        "x-real-ip": ip,
        "content-length": String(besar.length),
      });
      assert.equal(jujur.status, 204);

      // Content-Length yang dikarang kecil: yang menahan penghitung di jalur
      // stream, dan lemparannya harus tetap keluar sebagai 204.
      const bohong = await post(besar, { "x-real-ip": ip, "content-length": "10" });
      assert.equal(bohong.status, 204);
    });

    assert.deepEqual(baris, [], "kiriman kelewat besar tidak boleh menyentuh log sama sekali");
  });

  it("berhenti mencatat setelah jatah per IP habis", async () => {
    const ip = freshIp();
    const body = legacyReport({ "violated-directive": "img-src", "blocked-uri": "https://asing.test" });

    const baris = await capturingWarnings(async () => {
      for (let i = 0; i < PER_CSP_REPORT.max + 10; i++) {
        const response = await post(body, { "x-real-ip": ip });
        assert.equal(response.status, 204);
      }
    });

    // Satu halaman yang melanggar mengirim laporan di tiap pemuatan dan isinya
    // sama terus, jadi yang terbuang tidak menghilangkan informasi apa pun.
    assert.equal(baris.length, PER_CSP_REPORT.max);
  });

  /**
   * Sengaja paling akhir: tes ini menghabiskan langit-langit global, yang
   * kuncinya satu untuk seluruh proses.
   */
  it("tetap punya langit-langit saat tidak ada header IP sama sekali", async () => {
    // Tanpa header penunjuk IP, pagu per-IP dilewati sepenuhnya. Sikap itu benar
    // untuk form (yang rugi cuma pengunjung yang tidak bisa mengirim), tapi di
    // sini ia berarti log yang bisa dibanjiri siapa saja.
    const body = legacyReport({ "violated-directive": "img-src", "blocked-uri": "https://asing.test" });

    const baris = await capturingWarnings(async () => {
      for (let i = 0; i < PER_CSP_GLOBAL.max + 20; i++) {
        const response = await post(body);
        assert.equal(response.status, 204);
      }
    });

    assert.ok(
      baris.length <= PER_CSP_GLOBAL.max,
      `tanpa header IP pun harus ada batas, tapi tercatat ${baris.length} baris`
    );
    assert.ok(baris.length > 0, "yang di bawah langit-langitnya harus tetap tercatat");
  });
});
