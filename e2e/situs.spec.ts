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
