import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

/**
 * Menjaga satu aturan urutan yang tidak bisa dijaga oleh tipe mana pun.
 *
 * `openWhatsApp()` harus dipanggil sebelum `await` apa pun di handler submit:
 * browser cuma mengizinkan window.open selama masih dalam rangkaian langsung
 * sebuah klik, jadi memanggilnya setelah menunggu respons server akan diblokir
 * popup blocker. Aturan itu ditulis di CLAUDE.md dan diulang di tiga komentar,
 * tapi sampai berkas ini ada tidak satu pun tes yang gagal kalau satu `await`
 * disisipkan di depannya. Kegagalannya pun tidak muncul di CI maupun di layar
 * siapa pun yang menguji dengan popup blocker mati: ia cuma terjadi di sebagian
 * pengunjung, dan yang mereka lihat adalah WhatsApp yang tidak pernah terbuka.
 *
 * Yang diperiksa teks sumbernya, bukan perilakunya saat dijalankan. Hook React
 * butuh renderer untuk dipanggil, dan repo ini tidak memasang satu pun.
 * Membandingkan sumber sudah dipakai di tempat lain untuk alasan yang sama
 * (lihat scripts/apps-script/shared.test.ts).
 */

const SOURCE = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "useWhatsAppForm.ts"),
  "utf8"
);

/**
 * Isi handleSubmit saja, tanpa komentar.
 *
 * Dipotong di kedua ujungnya supaya `await` di bagian lain berkas (kalau nanti
 * ada) tidak ikut terhitung sebagai pelanggaran. Komentarnya dibuang karena
 * yang menjelaskan aturan ini justru menyebut kata "await" di kalimatnya, dan
 * tanpa dibuang kalimat itulah yang ditemukan lebih dulu. Cara yang sama
 * dipakai scripts/apps-script/shared.test.ts.
 */
function handleSubmitBody(): string {
  const start = SOURCE.indexOf("const handleSubmit");
  assert.notEqual(start, -1, "handleSubmit tidak ditemukan, tes ini perlu disesuaikan");

  const end = SOURCE.indexOf("return {", start);
  assert.notEqual(end, -1, "akhir handleSubmit tidak ditemukan, tes ini perlu disesuaikan");

  return SOURCE.slice(start, end)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
}

describe("urutan submit useWhatsAppForm", () => {
  it("memanggil openWhatsApp sebelum await apa pun", () => {
    const body = handleSubmitBody();
    const opened = body.indexOf("openWhatsApp(");
    const awaited = body.indexOf("await ");

    assert.notEqual(opened, -1, "openWhatsApp tidak dipanggil sama sekali");
    assert.notEqual(awaited, -1, "handler ini seharusnya masih menyimpan isiannya lewat await");
    assert.ok(
      opened < awaited,
      "openWhatsApp harus dipanggil sebelum await pertama, kalau tidak jendelanya diblokir browser"
    );
  });

  it("menyusun pesannya juga sebelum await, karena isinya dibaca dari FormData", () => {
    // buildLines menerima FormData dari elemen formnya. Dipanggil setelah
    // await, form-nya bisa sudah di-reset atau dilepas dari DOM oleh render
    // berikutnya, dan yang terkirim jadi pesan kosong.
    const body = handleSubmitBody();
    assert.ok(body.indexOf("buildLines(") < body.indexOf("await "));
  });
});
