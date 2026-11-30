import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toSearchPattern } from "./search-pattern";

/**
 * Hasil fungsi ini dikirim sebagai parameter $q, jadi ia tidak bisa mengubah
 * bentuk query GROQ-nya. Yang dijaga di sini perilakunya: pencarian awalan yang
 * berjalan sambil mengetik, dan kata kunci yang isinya cuma tanda baca tidak
 * boleh menghasilkan pola yang menjaring seluruh dataset.
 */
describe("toSearchPattern", () => {
  it("menjadikan tiap kata pola awalan", () => {
    assert.equal(toSearchPattern("kop"), "kop*");
    assert.equal(toSearchPattern("kopi manual brew"), "kopi* manual* brew*");
  });

  it("membuang tanda baca yang oleh GROQ dibaca sebagai pemisah token", () => {
    assert.equal(toSearchPattern("kopi, susu!"), "kopi* susu*");
  });

  it("meratakan spasi berlebih tanpa meninggalkan pola kosong", () => {
    // Pola kosong di tengah akan jadi "*" telanjang, yang cocok dengan apa pun.
    assert.equal(toSearchPattern("  kopi   susu  "), "kopi* susu*");
  });

  it("mengembalikan string kosong kalau tidak ada satu pun kata tersisa", () => {
    // Pemanggilnya memakai ini untuk memutuskan bahwa tidak ada pencarian sama
    // sekali, jadi "***" atau "*" di sini berarti daftar artikelnya disaring
    // oleh pola yang cocok dengan semuanya.
    assert.equal(toSearchPattern("!!! ???"), "");
    assert.equal(toSearchPattern("   "), "");
  });

  it("mempertahankan huruf beraksen dan angka", () => {
    assert.equal(toSearchPattern("café 2026"), "café* 2026*");
  });
});
