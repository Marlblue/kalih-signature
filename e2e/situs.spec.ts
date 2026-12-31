import type { Page } from "@playwright/test";
import { thankYouCookie } from "../lib/forms/thank-you";
import { catatJendelaBaru, expect, jendelaDibuka, test } from "./bantu";

test("beranda tampil", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Kalih Signature/);
  await expect(page.locator("h1")).toHaveCount(1);
});

test("artikel: cari, lalu buka artikelnya", async ({ page }) => {
  await page.goto("/artikel");
  await page.locator("#artikel-search").fill("tegal");
  await expect(page).toHaveURL(/\?q=tegal$/);

  await page.locator('a[href^="/artikel/"]').first().click();
  await expect(page).toHaveURL(/\/artikel\/[a-z0-9-]+$/);
  // Judul artikel satu-satunya h1, walau isi dari API memakai style h1 (16 Okt 2026).
  await expect(page.locator("h1")).toHaveCount(1);
});

async function isiFormKontak(page: Page) {
  await page.goto("/contact-us");
  // Tunggu sampai halaman terhidrasi; klik sebelum itu mengirim form secara biasa.
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Nama Lengkap").fill("Tes Otomatis");
  await page.getByPlaceholder("Nomor Telepon").fill("081234567890");
  await page.getByPlaceholder("Subjek").fill("Tes");
  await page.getByPlaceholder("Tulis pesan Anda...").fill("Pesan dari tes otomatis.");
  await page.getByRole("button", { name: "Kirim Pesan" }).click();
}

test("kontak: tersimpan, WhatsApp terbuka, lalu ke halaman terima kasih", async ({ page }) => {
  await catatJendelaBaru(page);
  // /api/pesan diteruskan ke Apps Script; di tes diganti balasan sukses, lengkap dengan
  // cookie yang membuka halaman terima kasih.
  await page.route("**/api/pesan", (route) =>
    route.fulfill({ json: { ok: true }, headers: { "set-cookie": thankYouCookie("kontak") } }),
  );
  await isiFormKontak(page);

  await expect(page).toHaveURL(/\/terima-kasih\/kontak$/);
  const [wa] = await jendelaDibuka(page);
  expect(new URL(wa).searchParams.get("text")).toContain("*Nama:* Tes Otomatis");
});

test("kontak: gagal simpan tetap memberi jalan ke WhatsApp", async ({ page }) => {
  await catatJendelaBaru(page);
  await page.route("**/api/pesan", (route) => route.fulfill({ status: 503, json: { ok: false } }));
  await isiFormKontak(page);

  await expect(page.getByText("Lanjutkan di WhatsApp")).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka WhatsApp" })).toHaveAttribute("href", /wa\.me|whatsapp\.com/);
});

test("menu tampil", async ({ page }) => {
  await page.goto("/menu");
  await expect(page.locator('img[src*="menu-kalih"], img[srcset*="menu-kalih"]').first()).toBeVisible();
});

test("pesan antar: isian sampai ke server dan WhatsApp", async ({ page }) => {
  await catatJendelaBaru(page);
  let terkirim = "";
  await page.route("**/api/pesan", (route) => {
    terkirim = route.request().postData() ?? "";
    return route.fulfill({ json: { ok: true }, headers: { "set-cookie": thankYouCookie("pesan-antar") } });
  });
  await page.goto("/hubungi");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("link", { name: /Pesan di GoFood/ })).toBeVisible();
  // Jalurnya bisa dimatikan lewat PESAN_LANGSUNG_TAYANG, dan itu bukan kerusakan.
  test.skip((await page.getByText("Pesan langsung ke Kalih").count()) === 0, "pesan langsung sedang dimatikan");
  await page.getByText("Pesan langsung ke Kalih").click();
  await page.getByLabel("Nama Penerima").fill("Tes Otomatis");
  await page.getByLabel("Nomor WhatsApp").fill("81234567890");
  await page.getByLabel("Alamat Antar").fill("Jl. Contoh No. 1, Tegal");
  const kirim = page.getByRole("button", { name: "Kirim Pesanan via WhatsApp" });

  // Tanpa satu menu pun, tidak ada yang boleh terkirim.
  await kirim.click();
  await expect(page.getByText("Pilih minimal satu menu")).toBeVisible();
  expect(terkirim).toBe("");
  expect(await jendelaDibuka(page)).toHaveLength(0);

  await page.getByRole("button", { name: "Minuman" }).click();
  await page.getByRole("button", { name: "Tambah Thai Tea" }).click();
  await page.getByRole("button", { name: "Tambah satu Thai Tea" }).click();
  // Menu di luar saran diketik sendiri, dan Enter tidak boleh mengirim form.
  await page.getByLabel("Cari atau ketik nama menu").fill("Wedang Uwuh");
  await page.getByLabel("Cari atau ketik nama menu").press("Enter");
  await page.getByLabel("Catatan").fill("es sedikit");
  await kirim.click();

  await expect(page).toHaveURL(/\/terima-kasih\/pesan-antar$/);
  expect(terkirim).toContain("+6281234567890");
  expect(terkirim.replaceAll("\r\n", "\n")).toContain("2x Thai Tea\n1x Wedang Uwuh\nCatatan: es sedikit");
  const [wa] = await jendelaDibuka(page);
  const pesan = new URL(wa).searchParams.get("text");
  expect(pesan).toContain("*Alamat:* Jl. Contoh No. 1, Tegal");
  expect(pesan).toContain("2x Thai Tea\n1x Wedang Uwuh");
});

test("ramadhan: paket, tempat, dan jumlah orang ikut terkirim", async ({ page }) => {
  await catatJendelaBaru(page);
  let terkirim = "";
  await page.route("**/api/pesan", (route) => {
    terkirim = route.request().postData() ?? "";
    return route.fulfill({ json: { ok: true }, headers: { "set-cookie": thankYouCookie("event") } });
  });
  await page.goto("/ramadhan");
  await page.waitForLoadState("networkidle");
  // Form-nya sengaja hilang begitu Ramadhan terakhir di lib/musim.ts lewat.
  const tanggal = page.getByLabel("Tanggal");
  test.skip((await tanggal.count()) === 0, "reservasi Ramadhan sedang ditutup");

  await page.getByRole("radio", { name: /Rombongan/ }).check();
  await tanggal.fill((await tanggal.getAttribute("min"))!);
  await page.getByLabel("Jumlah Orang").fill("12");
  await page.getByRole("radio", { name: /Taman/ }).first().check();
  await page.getByLabel("Nama Pemesan").fill("Tes Otomatis");
  await page.getByLabel("Nomor WhatsApp").fill("81234567890");
  await page.getByRole("button", { name: "Kirim Reservasi via WhatsApp" }).click();

  await expect(page).toHaveURL(/\/terima-kasih\/event$/);
  for (const isi of ["Paket: Rombongan", "Tempat: Taman", "Jumlah orang: 12"]) expect(terkirim).toContain(isi);
  const [wa] = await jendelaDibuka(page);
  expect(new URL(wa).searchParams.get("text")).toContain("*Paket:* Rombongan");
});
