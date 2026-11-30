import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  ALERT_INTERVAL_MS,
  LEAD_NOTIFY_CAP,
  alertOps,
  notifyLead,
  resetOpsAlertsForTest,
} from "./ops-alert";

const WEBHOOK = "https://hooks.example.test/kalih";

describe("alertOps", () => {
  const realFetch = globalThis.fetch;
  let sent: { url: string; body: Record<string, unknown> }[] = [];

  beforeEach(() => {
    sent = [];
    resetOpsAlertsForTest();
    process.env.OPS_ALERT_WEBHOOK_URL = WEBHOOK;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      sent.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
      return new Response(null, { status: 200 });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.OPS_ALERT_WEBHOOK_URL;
  });

  it("mengirim ke webhook dengan text dan content, supaya Telegram, Slack, dan Discord sama-sama membacanya", () => {
    assert.equal(alertOps("simpan-gagal:vendor", "form vendor gagal"), true);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, WEBHOOK);
    assert.match(String(sent[0].body.text), /form vendor gagal/);
    assert.equal(sent[0].body.content, sent[0].body.text);
  });

  it("tidak melakukan apa pun kalau webhook-nya belum diisi", () => {
    delete process.env.OPS_ALERT_WEBHOOK_URL;
    assert.equal(alertOps("simpan-gagal:vendor", "form vendor gagal"), false);
    assert.equal(sent.length, 0);
  });

  it("menahan pengulangan kunci yang sama sampai jedanya lewat", () => {
    // Secret yang tidak cocok membuat setiap submit gagal. Tanpa jeda, satu
    // masalah menjadi satu pesan per pengunjung.
    const start = 1_000_000;
    assert.equal(alertOps("simpan-gagal:vendor", "a", start), true);
    assert.equal(alertOps("simpan-gagal:vendor", "a", start + ALERT_INTERVAL_MS - 1), false);
    assert.equal(alertOps("simpan-gagal:vendor", "a", start + ALERT_INTERVAL_MS), true);
    assert.equal(sent.length, 2);
  });

  it("tidak menahan kunci lain, karena masalah di form berbeda harus tetap terlihat", () => {
    const start = 1_000_000;
    alertOps("simpan-gagal:vendor", "a", start);
    assert.equal(alertOps("simpan-gagal:komunitas", "b", start), true);
    assert.equal(sent.length, 2);
  });

  it("tidak mengirim apa pun dari next dev, karena .env.local di laptop memakai webhook produksi", () => {
    const env = process.env as Record<string, string | undefined>;
    const previous = env.NODE_ENV;
    env.NODE_ENV = "development";
    try {
      assert.equal(alertOps("simpan-gagal:vendor", "a"), false);
      assert.equal(notifyLead("vendor", {}), false);
      assert.equal(sent.length, 0);
    } finally {
      env.NODE_ENV = previous;
    }
  });

  it("tidak melempar walau webhook-nya gagal dihubungi", async () => {
    globalThis.fetch = (async () => {
      throw new Error("ECONNREFUSED");
    }) as unknown as typeof fetch;
    const realError = console.error;
    const logged: string[] = [];
    console.error = (message: string) => logged.push(message);
    try {
      assert.doesNotThrow(() => alertOps("simpan-gagal:vendor", "a"));
      await new Promise((resolve) => setImmediate(resolve));
      assert.match(logged.join("\n"), /webhook tidak bisa dihubungi/);
    } finally {
      console.error = realError;
    }
  });
});

describe("notifyLead", () => {
  const realFetch = globalThis.fetch;
  let sent: string[] = [];

  beforeEach(() => {
    sent = [];
    resetOpsAlertsForTest();
    process.env.OPS_ALERT_WEBHOOK_URL = WEBHOOK;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sent.push(String((JSON.parse(String(init.body)) as { text: string }).text));
      return new Response(null, { status: 200 });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.OPS_ALERT_WEBHOOK_URL;
  });

  it("menyebut nama form yang terbaca manusia dan sumber kampanyenya", () => {
    notifyLead("pesan:event", { utm_source: "google", utm_campaign: "wedding", gclid: "abc" });
    assert.equal(sent.length, 1);
    assert.match(sent[0], /Lead baru: Inquiry event/);
    assert.match(sent[0], /google \/ wedding, klik iklan Google/);
    // Nilai gclid-nya sendiri tidak berguna dibaca di grup.
    assert.doesNotMatch(sent[0], /abc/);
  });

  it("menandai lead tanpa parameter kampanye sebagai organik atau langsung", () => {
    notifyLead("vendor", {});
    assert.match(sent[0], /organik atau langsung/);
  });

  it("tetap mengirim label form yang belum terdaftar, supaya form baru tidak hilang diam-diam", () => {
    notifyLead("form-baru", {});
    assert.match(sent[0], /Lead baru: form-baru/);
  });

  it("berhenti setelah pagu per jam dan memberi tahu sekali bahwa notifikasinya dijeda", () => {
    const start = 5_000_000;
    for (let i = 0; i < LEAD_NOTIFY_CAP.max; i++) {
      assert.equal(notifyLead("pesan:kontak", {}, start + i), true);
    }
    assert.equal(notifyLead("pesan:kontak", {}, start + 100), false);
    assert.equal(notifyLead("pesan:kontak", {}, start + 101), false);

    const paused = sent.filter((text) => /dijeda/.test(text));
    assert.equal(paused.length, 1);
    assert.equal(sent.length, LEAD_NOTIFY_CAP.max + 1);

    // Begitu jendelanya lewat, notifikasi jalan lagi.
    assert.equal(notifyLead("pesan:kontak", {}, start + LEAD_NOTIFY_CAP.windowMs + 1), true);
  });
});
