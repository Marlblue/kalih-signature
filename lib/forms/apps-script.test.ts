import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { postToAppsScript } from "./apps-script";

/**
 * Semua cabang kegagalan postToAppsScript.
 *
 * Justru cabang-cabang inilah alasan form dipindahkan dari browser ke route
 * handler: dulu browser mem-POST langsung dengan `mode: "no-cors"`, yang selalu
 * resolve, jadi Apps Script balas 500, URL deployment kedaluwarsa, atau kuota
 * email habis pun pengunjung tetap melihat "Terima kasih". Kalau salah satu
 * cabang di sini diam-diam berubah jadi { ok: true }, situsnya kembali
 * berbohong ke pengunjung tanpa ada yang gagal di mana pun.
 *
 * `fetch` global di-stub, jadi tidak ada permintaan yang benar-benar berangkat.
 */
const SCRIPT_URL = "https://script.google.test/exec";
const FIELDS = { name: "Rina Prasetya", message: "Halo" };

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function stubFetch(handler: () => Promise<Response> | Response) {
  globalThis.fetch = (async () => handler()) as typeof fetch;
}

function jsonResponse(body: string, status = 200): Response {
  return new Response(body, { status, headers: { "content-type": "application/json" } });
}

describe("postToAppsScript", () => {
  it("berhasil hanya kalau body-nya JSON dengan status ok", async () => {
    stubFetch(() => jsonResponse(JSON.stringify({ status: "ok" })));
    assert.deepEqual(await postToAppsScript(SCRIPT_URL, FIELDS), { ok: true });
  });

  it("tetap berhasil untuk script lama yang cuma menjawab status ok", async () => {
    // .gs tidak ikut ter-deploy. Sampai keempat script ditempel ulang, jawaban
    // tanpa `mail` dan `duplicate` harus tetap terbaca sebagai sukses biasa.
    stubFetch(() => jsonResponse(JSON.stringify({ status: "ok" })));
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, true);
    assert.equal(result.ok && result.mailFailed, undefined);
    assert.equal(result.ok && result.duplicate, undefined);
  });

  it("melaporkan email yang gagal tanpa menjadikan submit-nya gagal", async () => {
    stubFetch(() => jsonResponse(JSON.stringify({ status: "ok", mail: "failed" })));
    assert.deepEqual(await postToAppsScript(SCRIPT_URL, FIELDS), { ok: true, mailFailed: true });
  });

  it("tidak menandai apa pun saat emailnya terkirim", async () => {
    stubFetch(() => jsonResponse(JSON.stringify({ status: "ok", mail: "sent" })));
    assert.deepEqual(await postToAppsScript(SCRIPT_URL, FIELDS), { ok: true });
  });

  it("melaporkan kiriman ulang yang tidak ditulis dua kali sebagai berhasil", async () => {
    // Pengunjung yang mengirim ulang setelah dijawab gagal harus melihat
    // berhasil: datanya memang sudah tersimpan dari kiriman pertama.
    stubFetch(() => jsonResponse(JSON.stringify({ status: "ok", duplicate: true })));
    assert.deepEqual(await postToAppsScript(SCRIPT_URL, FIELDS), { ok: true, duplicate: true });
  });

  it("gagal saat script sedang sibuk memegang kuncinya", async () => {
    stubFetch(() => jsonResponse(JSON.stringify({ status: "error", error: "busy" })));
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
  });

  it("meneruskan field sebagai form-urlencoded", async () => {
    let sentBody = "";
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sentBody = String(init.body);
      return jsonResponse(JSON.stringify({ status: "ok" }));
    }) as unknown as typeof fetch;

    await postToAppsScript(SCRIPT_URL, { name: "Budi & Co", message: "a=b" });
    const parsed = new URLSearchParams(sentBody);
    assert.equal(parsed.get("name"), "Budi & Co");
    assert.equal(parsed.get("message"), "a=b");
  });

  it("gagal saat HTTP-nya bukan 2xx", async () => {
    stubFetch(() => new Response("Internal Server Error", { status: 500 }));
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
    assert.match(result.ok === false ? result.reason : "", /HTTP 500/);
  });

  it("gagal saat responsnya HTML, bukan JSON", async () => {
    // Script yang error mengembalikan halaman HTML dengan status 200. Tanpa
    // pemeriksaan ini, kegagalan itu terbaca sebagai sukses.
    stubFetch(() => new Response("<!DOCTYPE html><title>Error</title>", { status: 200 }));
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
    assert.match(result.ok === false ? result.reason : "", /bukan JSON/);
  });

  it("gagal saat JSON-nya sah tapi status-nya bukan ok", async () => {
    stubFetch(() => jsonResponse(JSON.stringify({ status: "error", error: "unauthorized" })));
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
    assert.equal(result.ok === false ? result.reason : "", "unauthorized");
  });

  it("gagal saat koneksinya putus", async () => {
    stubFetch(() => {
      throw new Error("fetch failed");
    });
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
    assert.match(result.ok === false ? result.reason : "", /request gagal setelah \d+ ms: fetch failed/);
  });

  it("gagal saat Apps Script tidak menjawab sampai batas waktu", async () => {
    // AbortSignal.timeout melempar TimeoutError, dan yang penting hasilnya
    // ok:false, bukan menggantung atau dianggap berhasil.
    stubFetch(() => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    });
    const result = await postToAppsScript(SCRIPT_URL, FIELDS);
    assert.equal(result.ok, false);
    assert.match(result.ok === false ? result.reason : "", /request gagal/);
  });
});
