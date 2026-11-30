import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Studio hanya alat editor (dan halaman terima-kasih cuma berarti tepat
      // setelah submit), jadi keduanya tidak punya isi untuk pencari. Kalau
      // /hubungi/legal-clinic dicabut lagi, penahannya dipasang lewat metadata
      // robots di halamannya sendiri, bukan di sini: Disallow membuat Google
      // berhenti merayapi halamannya, sehingga noindex di dalamnya tidak pernah
      // terbaca dan URL lamanya bisa tetap nongol di hasil pencarian.
      disallow: ["/studio", "/hubungi/legal-clinic/terima-kasih", "/terima-kasih"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
