import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";

/**
 * Setiap <Image> yang menampilkan gambar transparan dari /public wajib
 * `unoptimized`.
 *
 * Lewat /_next/image, klien yang Accept-nya tanpa image/webp diberi JPEG, dan
 * JPEG tidak punya alpha: latar transparannya jadi hitam. Proxy hosting
 * menyimpan respons itu per URL tanpa Vary, jadi satu permintaan crawler cukup
 * untuk membuat semua pengunjung melihat logo hitam. Itu terjadi pada wordmark
 * v3 (19 September 2026), dan sebelumnya pada AVIF. Kesalahannya tidak terlihat
 * di build lokal, di preview, maupun di browser pengembang, jadi tes inilah
 * satu-satunya yang menahannya sebelum sampai produksi.
 *
 * Hanya `src` berupa string literal yang diperiksa. Gambar dari Sanity atau dari
 * variabel tidak terjangkau di sini: kalau suatu saat ada yang transparan, beri
 * `unoptimized` juga.
 */
const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE_DIRS = ["app", "components"];

function listTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listTsx(full);
    return entry.name.endsWith(".tsx") ? [full] : [];
  });
}

async function hasTransparency(file: string): Promise<boolean> {
  const { data } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

type LocalImage = { component: string; src: string; unoptimized: boolean };

function findLocalImages(): LocalImage[] {
  const found: LocalImage[] = [];
  for (const dir of SOURCE_DIRS) {
    for (const file of listTsx(path.join(ROOT, dir))) {
      const source = readFileSync(file, "utf8");
      for (const [element] of source.matchAll(/<Image\b[\s\S]*?\/>/g)) {
        const src = element.match(/\bsrc=(?:"|\{\s*")(\/[^"]+)"/)?.[1];
        if (!src) continue;
        found.push({
          component: path.relative(ROOT, file),
          src,
          unoptimized: /\bunoptimized\b(?!=\{\s*false\s*\})/.test(element),
        });
      }
    }
  }
  return found;
}

describe("gambar transparan di /public", () => {
  const images = findLocalImages();

  it("pemindainya menemukan logo navbar", () => {
    // Kalau pola regex di atas berhenti cocok (misalnya komponennya berganti
    // nama), tes di bawah lulus tanpa memeriksa apa pun. Ini penahannya.
    assert.ok(
      images.some((image) => image.component.endsWith("Navbar.tsx")),
      "logo di Navbar.tsx tidak terbaca pemindai",
    );
  });

  it("semuanya dipasang dengan unoptimized", async () => {
    const offenders: string[] = [];
    for (const image of images) {
      if (image.unoptimized) continue;
      if (await hasTransparency(path.join(ROOT, "public", image.src))) {
        offenders.push(`${image.component}: ${image.src}`);
      }
    }
    assert.deepEqual(offenders, [], "gambar transparan lewat optimizer, bisa tersaji sebagai JPEG hitam");
  });
});
