import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

/**
 * Menjaga blok bersama di berkas .gs tetap identik.
 *
 * Keempat berkas Apps Script di folder ini membawa salinan fungsi yang sama,
 * dan itu tidak bisa dihindari: tiap Sheet adalah project terpisah yang tidak
 * bisa memuat modul dari project lain. Yang bisa dihindari adalah salinan yang
 * menyimpang tanpa ketahuan — dan di sini itu mudah terjadi, karena berkas .gs
 * tidak ikut di-build, tidak ikut di-lint, dan tidak ikut ter-deploy. Satu
 * perbaikan yang cuma diterapkan di tiga dari empat berkas tidak membuat apa
 * pun gagal di mana pun.
 *
 * Yang dibandingkan hanya kodenya. Komentar sengaja boleh berbeda per berkas
 * karena sebagian butuh catatan yang khas formnya, jadi seluruh komentar
 * dibuang dulu sebelum dibandingkan.
 */

const FOLDER = dirname(fileURLToPath(import.meta.url));

/** Nama yang harus sama persis di semua berkas — lihat _shared.gs. */
const SHARED_NAMES = [
  "notifyEmail",
  "tokenMatches",
  "RISKY_FIRST_CHARS",
  "safeCell",
  "isUnauthorized",
  "SUBMISSION_TTL_SECONDS",
  "saveOnce",
  "sendNotification",
  "attributionFields",
  "attributionColumn",
  "writeAttribution",
  "postToWebhook",
  "yesterdayInJakarta",
  "countRowsOn",
  "sendDailyRecap",
  "pasangRekapHarian",
];

const CANONICAL_FILE = "_shared.gs";

function formFiles(): string[] {
  return readdirSync(FOLDER)
    .filter((name) => name.endsWith(".gs") && name !== CANONICAL_FILE)
    .sort();
}

function read(name: string): string {
  return readFileSync(join(FOLDER, name), "utf8");
}

/**
 * Pola `//` sengaja hanya menjaring baris yang diawali `//`, bukan di mana pun.
 * Kalau tidak, "https://server-asing/..." di dalam string ikut terpotong dan
 * dua berkas yang sebenarnya sama bisa terbaca berbeda.
 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[ \t]*\/\/.*$/gm, "");
}

/**
 * Mengambil satu definisi apa adanya, dari baris pembukanya sampai baris
 * penutup di kolom nol. Bentuk itu berlaku untuk semua berkas di sini karena
 * seluruhnya diformat dengan gaya yang sama.
 *
 * Dipecah per /\r?\n/, bukan "\n". Berkas yang tersimpan dengan CRLF (checkout
 * Windows sebelum ada .gitattributes, atau editor yang menyimpan berkas baru
 * dengan akhir baris OS) membuat tiap baris berakhiran "\r", sehingga baris
 * penutup "}" tidak pernah cocok dan tesnya gagal padahal isinya sama.
 */
function extract(source: string, name: string): string {
  const lines = stripComments(source).split(/\r?\n/);
  const start = lines.findIndex(
    (line) => line.startsWith(`function ${name}(`) || line.startsWith(`var ${name} =`)
  );
  assert.notEqual(start, -1, `definisi "${name}" tidak ditemukan`);

  // Deklarasi var-nya satu baris, jadi tidak perlu dicari penutupnya.
  if (lines[start].startsWith("var ")) return lines[start].trim();

  const end = lines.findIndex((line, index) => index > start && line === "}");
  assert.notEqual(end, -1, `penutup "${name}" tidak ditemukan`);

  return lines
    .slice(start, end + 1)
    .join("\n")
    .trim();
}

describe("blok bersama Apps Script", () => {
  it("menemukan keempat berkas form", () => {
    // Kalau ada berkas form baru, ia ikut terjaring sendiri. Jumlahnya
    // ditegaskan supaya berkas yang hilang juga ketahuan.
    assert.equal(formFiles().length, 4);
  });

  for (const name of SHARED_NAMES) {
    it(`"${name}" sama persis di semua berkas`, () => {
      const canonical = extract(read(CANONICAL_FILE), name);

      for (const file of formFiles()) {
        assert.equal(
          extract(read(file), name),
          canonical,
          `${file} menyimpang dari ${CANONICAL_FILE} pada "${name}". ` +
            `Samakan isinya, lalu tempel ulang berkas itu ke editor Apps Script ` +
            `dan Deploy > Manage deployments > Version: New version.`
        );
      }
    });
  }

  it("doPost di tiap berkas menulis lewat saveOnce dan melaporkan email lewat sendNotification", () => {
    // Fungsi bersama yang sama persis tidak ada gunanya kalau doPost di salah
    // satu berkas tidak memanggilnya: form itu kembali menulis kiriman ulang
    // sebagai baris baru dan menelan kegagalan email, tanpa ada yang gagal.
    for (const file of formFiles()) {
      const doPost = extract(read(file), "doPost");
      assert.match(doPost, /saveOnce\(params, function \(\) \{/, `${file}: doPost tidak memakai saveOnce`);
      assert.match(doPost, /sendNotification\(/, `${file}: doPost tidak memakai sendNotification`);
      assert.doesNotMatch(doPost, /MailApp\.sendEmail/, `${file}: doPost memanggil MailApp langsung`);
      assert.match(doPost, /mail: mail/, `${file}: doPost tidak melaporkan hasil email`);
    }
  });

  it("doPost di tiap berkas menulis asal kunjungan tepat sesudah barisnya, di dalam saveOnce", () => {
    // Route handler sudah meneruskan UTM dan click id ke keempat script. Script
    // yang lupa memanggil writeAttribution tidak gagal apa-apa: parameternya
    // cuma diabaikan, dan lead dari form itu tersimpan tanpa asal kampanyenya.
    // Harus di dalam saveOnce karena getLastRow() baru pasti menunjuk baris
    // kiriman ini selama kunci skripnya dipegang.
    for (const file of formFiles()) {
      const doPost = extract(read(file), "doPost");
      assert.match(
        doPost,
        /appendRow\([\s\S]*\n\s*writeAttribution\(sheet, params\);\n {2}\}\);/,
        `${file}: doPost tidak memanggil writeAttribution sesudah appendRow di dalam saveOnce`
      );
    }
  });

  it("tiap berkas punya kirimRekapHarian yang dipanggil trigger dari pasangRekapHarian", () => {
    // pasangRekapHarian mendaftarkan trigger berdasarkan NAMA fungsi. Berkas yang
    // tidak punya fungsi dengan nama itu tetap bisa memasang trigger-nya tanpa
    // error, lalu gagal diam-diam tiap pagi di Executions yang tidak dipantau.
    const handler = extract(read(CANONICAL_FILE), "pasangRekapHarian").match(/newTrigger\("([A-Za-z]+)"\)/)?.[1];
    assert.equal(handler, "kirimRekapHarian");
    for (const file of formFiles()) {
      assert.match(
        extract(read(file), "kirimRekapHarian"),
        /return sendDailyRecap\(/,
        `${file}: kirimRekapHarian tidak memanggil sendDailyRecap`
      );
    }
  });

  it("daftar kolom atribusi sama dengan field yang diteruskan route handler", async () => {
    const { ATTRIBUTION_FIELDS } = await import("../../lib/forms/attribution");
    const keys = [...extract(read(CANONICAL_FILE), "attributionFields").matchAll(/key: "([a-z_]+)"/g)].map(
      (match) => match[1]
    );
    assert.deepEqual(keys, [...ATTRIBUTION_FIELDS]);
  });

  it("tidak ada berkas yang membaca e.parameter tanpa penjaga", () => {
    // isUnauthorized memperhitungkan `e` yang tidak ada, jadi saat
    // SHARED_SECRET belum diisi pemeriksaan itu lolos dan doPost yang
    // melanjutkan. Baris `const params = e.parameter;` di sana akan melempar,
    // dan yang dibalas ke route handler bukan JSON melainkan halaman galat.
    for (const file of formFiles()) {
      assert.ok(
        !/const params = e\.parameter;/.test(read(file)),
        `${file} membaca e.parameter tanpa penjaga; pakai (e && e.parameter) || {}`
      );
    }
  });
});

/**
 * Mengambil kunci tingkat atas dari satu object literal, dibaca sebagai teks.
 *
 * Sengaja tidak mengimpor konstantanya. `RULES_BY_FORM_TYPE` tidak diekspor,
 * dan mengekspornya cuma demi satu tes berarti melebarkan permukaan modul
 * produksi untuk kebutuhan tes. Sisi `.gs` juga tidak bisa diimpor sama
 * sekali: berkas itu bukan modul, ia dievaluasi di runtime Apps Script. Jadi
 * satu-satunya cara membandingkan keduanya dengan cara yang sama adalah
 * membaca sumbernya, dan berkas ini memang sudah bekerja begitu.
 *
 * Bentuknya berlaku untuk dua berkas yang dibandingkan di bawah: deklarasinya
 * berakhir dengan `{`, kuncinya di indentasi dua spasi, penutupnya `};` di
 * kolom nol.
 */
function topLevelKeys(source: string, declaration: string): string[] {
  const lines = stripComments(source).split(/\r?\n/);
  const start = lines.findIndex(
    (line) => line.startsWith(`const ${declaration}`) && line.trimEnd().endsWith("{")
  );
  assert.notEqual(start, -1, `deklarasi "${declaration}" tidak ditemukan`);

  const end = lines.findIndex((line, index) => index > start && line === "};");
  assert.notEqual(end, -1, `penutup "${declaration}" tidak ditemukan`);

  const keys = lines
    .slice(start + 1, end)
    .filter((line) => /^ {2}[A-Za-z_]\w*:/.test(line))
    .map((line) => line.trim().split(":")[0]);

  assert.ok(keys.length > 0, `tidak ada kunci terbaca di "${declaration}"`);
  return keys;
}

/**
 * Jenis form harus dikenal di dua sisi sekaligus.
 *
 * Ini satu-satunya jebakan yang disebut namanya di CLAUDE.md tapi belum punya
 * tes. Akibatnya juga sudah diketahui persis: jenis yang cuma ditambahkan di
 * satu sisi membuat submitnya ditolak dengan "unknown form type". Yang bikin
 * mahal bukan galatnya, tapi kapan ia muncul. Berkas .gs tidak ikut di-build,
 * di-lint, maupun di-deploy, jadi tidak ada satu pun gerbang yang menyentuhnya
 * — ketidakcocokannya baru terasa sebagai form yang gagal terkirim di
 * produksi, sesudah berkasnya ditempel manual ke editor Apps Script.
 *
 * Dibandingkan sebagai himpunan, bukan urutan. Urutan di `FORM_TYPES` memang
 * berpengaruh, tapi cuma pada urutan tab yang dibuat `pasangRekapHarian`, dan
 * itu bukan hal yang layak memerahkan tes.
 */
describe("jenis form dikenal di dua sisi", () => {
  it("kunci RULES_BY_FORM_TYPE sama dengan kunci FORM_TYPES", () => {
    // read() sudah menggabungkan dengan FOLDER, jadi jalurnya relatif dari
    // folder ini.
    const route = topLevelKeys(
      read(join("..", "..", "app", "api", "pesan", "route.ts")),
      "RULES_BY_FORM_TYPE"
    );
    const appsScript = topLevelKeys(read("pesan-form.gs"), "FORM_TYPES");

    const hanyaDiRoute = route.filter((key) => !appsScript.includes(key));
    const hanyaDiAppsScript = appsScript.filter((key) => !route.includes(key));

    assert.deepEqual(
      hanyaDiRoute,
      [],
      `ada di RULES_BY_FORM_TYPE tapi tidak di FORM_TYPES: ${hanyaDiRoute.join(", ")}. ` +
        "Submit jenis ini akan ditolak Apps Script dengan \"unknown form type\"."
    );
    assert.deepEqual(
      hanyaDiAppsScript,
      [],
      `ada di FORM_TYPES tapi tidak di RULES_BY_FORM_TYPE: ${hanyaDiAppsScript.join(", ")}. ` +
        "Route handler akan menolaknya sebelum sampai ke Apps Script."
    );
  });
});
