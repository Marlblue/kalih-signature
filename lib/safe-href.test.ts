import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { safeExternalHref } from "./safe-href";
import { serializeJsonLd } from "./json-ld";

describe("safeExternalHref", () => {
  it("meloloskan tautan web, email, dan telepon yang wajar", () => {
    assert.equal(safeExternalHref("https://kalihcoffee.com"), "https://kalihcoffee.com");
    assert.equal(safeExternalHref("http://contoh.test/artikel"), "http://contoh.test/artikel");
    assert.equal(safeExternalHref("mailto:halo@kalihcoffee.com"), "mailto:halo@kalihcoffee.com");
    assert.equal(safeExternalHref("tel:+6282328080354"), "tel:+6282328080354");
  });

  it("meloloskan tautan relatif dan anchor", () => {
    assert.equal(safeExternalHref("/artikel"), "/artikel");
    assert.equal(safeExternalHref("#bagian-dua"), "#bagian-dua");
  });

  it("menjatuhkan URL protokol-relatif yang menyamar sebagai tautan relatif", () => {
    // "//host/..." diawali garis miring persis seperti "/artikel", tapi ia URL
    // absolut ke host lain yang cuma mewarisi skema halaman ini. Sebelum
    // diperiksa terpisah, bentuk itu lolos lewat cabang "tautan relatif" dan
    // dirender apa adanya, sehingga tautan keluar di dalam dokumen Sanity
    // terbaca seperti tautan internal bagi yang meninjau isinya.
    assert.equal(safeExternalHref("//situs-asing.example/phish"), undefined);
    assert.equal(safeExternalHref("  //situs-asing.example  "), undefined);
    // Yang berikut tetap harus lolos: satu garis miring adalah path sungguhan.
    assert.equal(safeExternalHref("/artikel/kopi"), "/artikel/kopi");
  });

  it("menjatuhkan skema yang bisa mengeksekusi kode", () => {
    // React 19 memperingatkan javascript: tapi belum memblokirnya, jadi tanpa
    // saringan ini tautan seperti itu tetap dirender dan tetap berjalan.
    assert.equal(safeExternalHref("javascript:alert(1)"), undefined);
    assert.equal(safeExternalHref("JavaScript:alert(1)"), undefined);
    assert.equal(safeExternalHref("  javascript:alert(1)  "), undefined);
    assert.equal(safeExternalHref("vbscript:msgbox(1)"), undefined);
    assert.equal(safeExternalHref("data:text/html,<script>alert(1)</script>"), undefined);
  });

  it("menjatuhkan nilai yang bukan string atau kosong", () => {
    assert.equal(safeExternalHref(undefined), undefined);
    assert.equal(safeExternalHref(null), undefined);
    assert.equal(safeExternalHref(42), undefined);
    // String kosong dijawab undefined, bukan "": <a href=""> memuat ulang
    // halaman yang sedang dibuka.
    assert.equal(safeExternalHref("   "), undefined);
  });
});

describe("serializeJsonLd", () => {
  it("menutup penutup tag script yang datang dari isi dokumen", () => {
    // Ini yang sebenarnya ditutup: judul artikel dari Sanity yang memuat
    // "</script>" mengakhiri blok JSON-LD lebih awal, dan sisanya dibaca
    // browser sebagai HTML.
    const jahat = "Kopi</script><script>alert(document.domain)</script>";
    const hasil = serializeJsonLd({ headline: jahat });
    assert.equal(hasil.includes("</script>"), false);
    assert.match(hasil, /\\u003c/);
  });

  it("tetap menghasilkan JSON yang isinya sama persis", () => {
    const data = { headline: "Kopi <b>enak</b>", nested: { url: "https://a.test/?x=1&y=2" } };
    assert.deepEqual(JSON.parse(serializeJsonLd(data)), data);
  });
});
