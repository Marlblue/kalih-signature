import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { LEAD_EVENT, trackLead } from "./analytics";

/**
 * window tidak ada di Node, jadi dipasang sebagai stub. Lihat catatan yang sama
 * di lib/forms/whatsapp.test.ts.
 */
function stubWindow(value: Record<string, unknown>): void {
  Object.defineProperty(globalThis, "window", { value, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("trackLead", () => {
  it("membuat dataLayer sendiri kalau GTM belum sempat dimuat", () => {
    // GTM memproses antrean ini begitu skripnya jalan, jadi event dari
    // pengunjung yang lebih cepat dari GTM tidak boleh hilang.
    const target: { dataLayer?: unknown[] } = {};
    stubWindow(target);

    trackLead("legal-clinic");
    assert.deepEqual(target.dataLayer, [{ event: LEAD_EVENT, form_type: "legal-clinic" }]);
  });

  it("menambah ke dataLayer yang sudah ada tanpa menggantinya", () => {
    const existing = [{ event: "gtm.js" }];
    const target = { dataLayer: existing };
    stubWindow(target);

    trackLead("kontak");
    assert.equal(target.dataLayer, existing);
    assert.equal(existing.length, 2);
  });

  it("cuma mengirim jenis form dan penanda kiriman, tanpa isian pengunjung", () => {
    // dataLayer dibaca semua tag di container, termasuk piksel pihak ketiga.
    const target: { dataLayer?: Record<string, unknown>[] } = {};
    stubWindow(target);

    trackLead("vendor", "3f2c1a9e-8b7d-4c6e-9a5f-1b2c3d4e5f60");
    assert.deepEqual(Object.keys(target.dataLayer?.[0] ?? {}).sort(), [
      "event",
      "event_id",
      "form_type",
    ]);
  });

  it("membawa event_id supaya Lead dari Pixel dan CAPI bisa disatukan Meta", () => {
    const target: { dataLayer?: Record<string, unknown>[] } = {};
    stubWindow(target);

    trackLead("kontak", "3f2c1a9e-8b7d-4c6e-9a5f-1b2c3d4e5f60");
    assert.equal(target.dataLayer?.[0]?.event_id, "3f2c1a9e-8b7d-4c6e-9a5f-1b2c3d4e5f60");
  });

  it("tidak menulis event_id kosong kalau penandanya tidak ada", () => {
    // event_id berisi string kosong akan dipetakan GTM apa adanya, dan Meta
    // menyatukan semua Lead yang kebetulan membawa event_id kosong yang sama.
    const target: { dataLayer?: Record<string, unknown>[] } = {};
    stubWindow(target);

    trackLead("kontak", null);
    assert.equal("event_id" in (target.dataLayer?.[0] ?? {}), false);
  });
});
