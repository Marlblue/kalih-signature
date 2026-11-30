import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_PAGE, MAX_QUERY_LENGTH, clampPage, clampQuery } from "./artikel-params";

/**
 * Keduanya satu-satunya yang berdiri antara URL yang diketik siapa pun dan
 * parameter yang dikirim ke Sanity, dan keduanya sempat tidak punya tes sama
 * sekali karena tinggal di dalam berkas page.tsx yang tidak bisa diimpor.
 *
 * Yang paling penting di sini kasus Infinity: "?page=1e999" pernah membuat
 * $start dan $end di-serialize jadi null, query-nya ditolak Sanity, dan
 * halamannya membalas 500. Perbaikannya sudah ada di kodenya sejak lama, tapi
 * sampai sekarang tidak ada apa pun yang gagal kalau Math.trunc atau
 * Number.isFinite dicabut lagi.
 */
describe("clampPage", () => {
  it("jatuh ke halaman pertama untuk nilai yang tidak masuk akal", () => {
    for (const raw of [undefined, "", "   ", "abc", "0", "-3", "NaN"]) {
      assert.equal(clampPage(raw), 1, `nilai "${raw}" seharusnya jadi 1`);
    }
  });

  it("menolak Infinity, bukan meneruskannya sebagai nomor halaman", () => {
    assert.equal(clampPage("1e999"), 1);
    assert.equal(clampPage("Infinity"), 1);
  });

  it("membuang bagian pecahan", () => {
    assert.equal(clampPage("2.7"), 2);
  });

  it("meloloskan nomor halaman yang wajar apa adanya", () => {
    assert.equal(clampPage("3"), 3);
    assert.equal(clampPage(String(MAX_PAGE)), MAX_PAGE);
  });

  it("menjepit atasnya di MAX_PAGE", () => {
    // Tiap nomor halaman berangkat ke Sanity sebagai pasangan $start/$end yang
    // berbeda, jadi rentang yang diizinkan adalah banyaknya kunci cache CDN
    // yang bisa dipaksa meleset.
    assert.equal(clampPage("99999"), MAX_PAGE);
  });
});

describe("clampQuery", () => {
  it("mengembalikan string kosong untuk parameter yang tidak ada atau cuma spasi", () => {
    assert.equal(clampQuery(undefined), "");
    assert.equal(clampQuery("   "), "");
  });

  it("merapikan spasi di kedua ujungnya", () => {
    assert.equal(clampQuery("  kopi  "), "kopi");
  });

  it("memotong kata kunci yang sengaja dipanjangkan", () => {
    assert.equal(clampQuery("a".repeat(500)).length, MAX_QUERY_LENGTH);
  });
});
