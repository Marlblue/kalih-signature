import type { MetadataRoute } from "next";
import { getArticleSitemapEntries } from "@/lib/sanity/queries";
import { SITE_URL } from "@/lib/constants";
import { ramadhanBerikutnya } from "@/lib/musim";
import { RAMADHAN_TAYANG } from "@/lib/ramadhan";

/**
 * Tanpa ini sitemap-nya di-generate sekali saat build lalu tidak pernah
 * berubah lagi (tabel rute `next build` menandainya "Static"), sementara
 * daftar artikelnya datang dari Sanity. Artikel yang baru dipublish sudah
 * tampil di situs dalam semenit lewat ISR, tapi tidak pernah masuk sitemap
 * sampai ada deploy berikutnya. Satu jam sudah cukup: sitemap tidak perlu
 * seketat halaman artikelnya sendiri.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Halaman statis sengaja tanpa lastModified. Isinya cuma berubah saat
  // kodenya diedit, dan `new Date()` di sini akan menandai semuanya "baru
  // berubah" tiap kali sitemap dibuat ulang — Google berhenti memercayai
  // lastmod yang selalu bergerak, jadi lebih baik tidak mengirimnya sama
  // sekali daripada mengirim tanggal yang salah.
  const staticRoutes = [
    "",
    "/menu",
    "/event",
    "/artikel",
    "/contact-us",
    "/hubungi",
    "/hubungi/kolaborasi",
    "/hubungi/komunitas",
    // Tidak ditautkan dari halaman mana pun (lihat app/(site)/vendor/page.tsx),
    // jadi entri ini satu-satunya cara mesin pencari menemukannya.
    "/vendor",
    ...(RAMADHAN_TAYANG && ramadhanBerikutnya() ? ["/ramadhan"] : []),
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  // Artikel punya tanggal revisi yang sebenarnya dari Sanity, jadi di sini
  // lastmod-nya bermakna dan layak dikirim.
  const entries = await getArticleSitemapEntries();
  const articleRoutes = entries.map(({ slug, updatedAt }) => ({
    url: `${SITE_URL}/artikel/${slug}`,
    lastModified: new Date(updatedAt),
  }));

  return [...staticRoutes, ...articleRoutes];
}
