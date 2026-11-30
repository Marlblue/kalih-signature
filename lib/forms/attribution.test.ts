import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  ATTRIBUTION_TTL_MS,
  appendAttribution,
  attributionFromSearch,
  captureAttribution,
  parseStoredAttribution,
} from "./attribution";

/**
 * window tidak ada di Node, jadi dipasang sebagai stub dengan localStorage
 * tiruan. Lihat catatan yang sama di lib/analytics.test.ts.
 */
function stubWindow(search: string, store: Map<string, string> = new Map()): Map<string, string> {
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  Object.defineProperty(globalThis, "window", {
    value: { location: { search }, localStorage },
    configurable: true,
  });
  return store;
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("attributionFromSearch", () => {
  it("mengambil UTM dan click id yang dikenal saja", () => {
    assert.deepEqual(
      attributionFromSearch("?utm_source=meta&utm_campaign=wedding&gclid=abc&ref=lain"),
      { utm_source: "meta", utm_campaign: "wedding", gclid: "abc" }
    );
  });

  it("mengembalikan null kalau tidak ada satu pun parameter atribusi", () => {
    assert.equal(attributionFromSearch("?q=kopi"), null);
    assert.equal(attributionFromSearch(""), null);
  });

  it("membuang nilai kelewat panjang atau berisi karakter kendali", () => {
    const long = "a".repeat(201);
    assert.equal(attributionFromSearch(`?gclid=${long}`), null);
    assert.equal(attributionFromSearch("?utm_source=a%0Ab"), null);
  });
});

describe("parseStoredAttribution", () => {
  const now = 10 * ATTRIBUTION_TTL_MS;

  it("membaca isi yang masih berlaku", () => {
    const raw = JSON.stringify({ capturedAt: now - 1000, values: { gclid: "abc" } });
    assert.deepEqual(parseStoredAttribution(raw, now), { gclid: "abc" });
  });

  it("mengabaikan isi yang sudah lewat 90 hari, karena gclid-nya tidak bisa dipakai lagi", () => {
    const raw = JSON.stringify({ capturedAt: now - ATTRIBUTION_TTL_MS, values: { gclid: "abc" } });
    assert.equal(parseStoredAttribution(raw, now), null);
  });

  it("mengabaikan isi rusak tanpa melempar", () => {
    assert.equal(parseStoredAttribution("{bukan json", now), null);
    assert.equal(parseStoredAttribution(JSON.stringify({ values: { gclid: "abc" } }), now), null);
  });
});

describe("captureAttribution dan appendAttribution", () => {
  it("menyimpan parameter pendaratan lalu menempelkannya di halaman lain yang URL-nya sudah bersih", () => {
    // Skenario yang jadi alasan berkas ini ada: mendarat dari iklan, pindah
    // halaman lewat navigasi client, baru mengirim form.
    const store = stubWindow("?utm_source=google&gclid=xyz");
    captureAttribution(1_000);

    stubWindow("", store);
    const form = new FormData();
    appendAttribution(form, 2_000);
    assert.equal(form.get("utm_source"), "google");
    assert.equal(form.get("gclid"), "xyz");
  });

  it("kunjungan tanpa parameter tidak menghapus atribusi yang masih berlaku", () => {
    const store = stubWindow("?fbclid=fb1");
    captureAttribution(1_000);
    stubWindow("/menu", store);
    captureAttribution(2_000);

    const form = new FormData();
    appendAttribution(form, 3_000);
    assert.equal(form.get("fbclid"), "fb1");
  });

  it("kunjungan berikutnya dari iklan lain menggantikan yang lama (last touch)", () => {
    const store = stubWindow("?utm_source=meta&fbclid=fb1");
    captureAttribution(1_000);
    stubWindow("?utm_source=google&gclid=g2", store);
    captureAttribution(2_000);

    stubWindow("", store);
    const form = new FormData();
    appendAttribution(form, 3_000);
    assert.equal(form.get("utm_source"), "google");
    assert.equal(form.get("gclid"), "g2");
    assert.equal(form.get("fbclid"), null);
  });

  it("tidak menambahkan apa pun kalau tidak ada atribusi", () => {
    stubWindow("");
    const form = new FormData();
    appendAttribution(form);
    assert.deepEqual([...form.keys()], []);
  });

  it("tidak melempar kalau localStorage diblokir browser", () => {
    Object.defineProperty(globalThis, "window", {
      value: {
        location: { search: "?gclid=abc" },
        get localStorage(): never {
          throw new Error("SecurityError");
        },
      },
      configurable: true,
    });
    assert.doesNotThrow(() => captureAttribution());
    const form = new FormData();
    assert.doesNotThrow(() => appendAttribution(form));
    // URL halaman form sendiri tetap terbaca walau penyimpanannya tidak.
    assert.equal(form.get("gclid"), "abc");
  });
});
