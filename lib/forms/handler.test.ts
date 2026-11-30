import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCrossSiteRequest, readFormSubmission } from "./handler";

const ENDPOINT = "https://kalihcoffee.com/api/pesan";

function requestWith(headers: Record<string, string>): Request {
  return new Request(ENDPOINT, { method: "POST", headers });
}

describe("isCrossSiteRequest", () => {
  it("meloloskan submit dari halaman situs ini sendiri", () => {
    const request = requestWith({
      origin: "https://kalihcoffee.com",
      host: "kalihcoffee.com",
    });
    assert.equal(isCrossSiteRequest(request), false);
  });

  it("menolak submit yang dipicu dari situs lain", () => {
    const request = requestWith({
      origin: "https://situs-asing.example",
      host: "kalihcoffee.com",
    });
    assert.equal(isCrossSiteRequest(request), true);
  });

  it("menolak subdomain yang menyamar sebagai domain utama", () => {
    const request = requestWith({
      origin: "https://kalihcoffee.com.penyerang.example",
      host: "kalihcoffee.com",
    });
    assert.equal(isCrossSiteRequest(request), true);
  });

  it("memakai X-Forwarded-Host saat ada di belakang proxy", () => {
    // Header Host di sini berisi alamat internal tempat Node mendengarkan;
    // yang dilihat pengunjung ada di X-Forwarded-Host.
    const request = requestWith({
      origin: "https://kalihcoffee.com",
      "x-forwarded-host": "kalihcoffee.com",
      host: "127.0.0.1:3000",
    });
    assert.equal(isCrossSiteRequest(request), false);
  });

  it("meloloskan localhost saat dikembangkan lokal", () => {
    const request = requestWith({
      origin: "http://localhost:3000",
      host: "localhost:3000",
    });
    assert.equal(isCrossSiteRequest(request), false);
  });

  it("membedakan port, karena origin yang berbeda port adalah situs berbeda", () => {
    const request = requestWith({
      origin: "http://localhost:4000",
      host: "localhost:3000",
    });
    assert.equal(isCrossSiteRequest(request), true);
  });

  it("meloloskan permintaan tanpa Origin (curl, bukan sesi browser)", () => {
    assert.equal(isCrossSiteRequest(requestWith({ host: "kalihcoffee.com" })), false);
  });

  it("menolak Origin yang tidak bisa diurai", () => {
    const request = requestWith({ origin: "bukan-url", host: "kalihcoffee.com" });
    assert.equal(isCrossSiteRequest(request), true);
  });
});

/**
 * Body berupa stream dengan ukuran yang ditentukan pemanggil.
 *
 * Dikirim potong-potong 1 KB, bukan sekali jalan, supaya yang diuji memang
 * penghitung di jalur stream: batasnya harus terpicu di tengah aliran, sebelum
 * seluruh byte-nya sempat ditampung.
 */
function streamingRequest(totalKb: number, headers: Record<string, string> = {}): Request {
  const chunk = new TextEncoder().encode("x".repeat(1024));
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < totalKb; i++) controller.enqueue(chunk);
      controller.close();
    },
  });

  return new Request(ENDPOINT, {
    method: "POST",
    headers: { host: "kalihcoffee.com", "content-type": "application/x-www-form-urlencoded", ...headers },
    body,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
}

/**
 * Gerbang ukuran body adalah satu-satunya penahan proses Node kehabisan memori,
 * dan proses itu melayani seluruh situs (lihat .github/workflows/deploy.yml).
 * Ia juga ditulis dengan konstruksi yang tidak lazim — Request disusun ulang
 * dengan body stream dan `duplex: "half"` yang ditempelkan lewat tipe
 * perantara — sehingga bisa berhenti bekerja diam-diam saat Next atau Node
 * dinaikkan versinya. Kalau itu terjadi, tidak ada yang gagal: permintaan besar
 * kembali diterima utuh, dan yang pertama tahu adalah pengunjung yang menemukan
 * situsnya mati.
 */
describe("readFormSubmission", () => {
  it("menolak body yang Content-Length-nya sudah melewati batas", async () => {
    // Ditolak sebelum satu byte pun dibaca: yang diperiksa cuma header.
    const request = new Request(ENDPOINT, {
      method: "POST",
      headers: { host: "kalihcoffee.com", "content-length": "70000" },
      body: "x".repeat(100),
    });

    const result = await readFormSubmission(request, "tes");
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.response.status, 413);
  });

  it("menolak body kelewat besar yang tidak membawa Content-Length", async () => {
    // Transfer-Encoding: chunked tidak punya header itu sama sekali, jadi
    // gerbang di atas melewatkannya dan yang menahan adalah penghitung di
    // jalur stream.
    const result = await readFormSubmission(streamingRequest(80), "tes");
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.response.status, 413);
  });

  it("menolak body kelewat besar yang Content-Length-nya dikarang kecil", async () => {
    // Nilai header bisa diisi apa saja. Yang menentukan harus byte yang
    // benar-benar lewat, bukan yang diakui pengirimnya.
    const result = await readFormSubmission(streamingRequest(80, { "content-length": "10" }), "tes");
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.response.status, 413);
  });

  it("membedakan body rusak dari body kelewat besar", async () => {
    // Ukurannya wajar, tapi isinya bukan form yang bisa diurai. Ini 400, bukan
    // 413: yang salah bentuknya, bukan besarnya.
    const request = new Request(ENDPOINT, {
      method: "POST",
      headers: { host: "kalihcoffee.com", "content-type": "multipart/form-data; boundary=xyz" },
      body: "bukan multipart sama sekali",
    });

    const result = await readFormSubmission(request, "tes");
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.response.status, 400);
  });

  it("meloloskan form berukuran wajar", async () => {
    const form = new FormData();
    form.set("name", "Ratna Wijaya");

    const request = new Request(ENDPOINT, {
      method: "POST",
      headers: { host: "kalihcoffee.com" },
      body: form,
    });

    const result = await readFormSubmission(request, "tes");
    assert.equal(result.ok, true);
    assert.equal(result.ok === true && result.form.get("name"), "Ratna Wijaya");
  });

  it("menolak submit dari origin lain sebelum body-nya dibaca", async () => {
    const result = await readFormSubmission(streamingRequest(1, { origin: "https://situs-lain.test" }), "tes");
    assert.equal(result.ok, false);
    assert.equal(result.ok === false && result.response.status, 403);
  });
});
