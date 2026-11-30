import type { NextConfig } from "next";

/**
 * Content Security Policy statis, tanpa nonce: nonce butuh render per permintaan, yang
 * mematikan prerender dan ISR tempat situs ini bergantung. Kebijakan lengkapnya masih
 * Report-Only (pelanggaran dikirim ke app/api/csp-report); empat direktif struktural sudah
 * ditegakkan lewat ENFORCED_CONTENT_SECURITY_POLICY.
 *
 * Sebelum diganti jadi header penegak, pastikan log /api/csp-report bersih untuk:
 *   - / : sudah (9 September 2026)
 *   - /hubungi (peta Google)
 *   - /artikel dan satu halaman artikel (gambar cdn.sanity.io)
 *   - /studio (butuh 'unsafe-eval', jadi tetap pakai aturannya sendiri)
 * dan tambahkan `upgrade-insecure-requests` saat itu juga (lihat commonDirectives).
 */

/**
 * script-src halaman situs. 'unsafe-inline' dibutuhkan bootstrap GTM (SiteShell.tsx) dan
 * skrip inline Next. Host selain googletagmanager.com dimuat oleh tag di container GTM
 * (Google Ads, GA4, Meta Pixel); kalau tag itu dicabut dari GTM, cabut juga host-nya di sini.
 */
const SCRIPT_SRC_SITE =
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://googleads.g.doubleclick.net https://capi-automation.s3.us-east-2.amazonaws.com";

/** Sanity Studio mengompilasi skema di browser, jadi hanya /studio yang diberi 'unsafe-eval'. */
const SCRIPT_SRC_STUDIO = `${SCRIPT_SRC_SITE} 'unsafe-eval'`;

const commonDirectives = (scriptSrc: string) => [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  // Form di situs ini semuanya mem-POST ke /api sendiri.
  "form-action 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  // cdn.sanity.io untuk Studio (situs memakai /_next/image). Host Google dan facebook.com
  // adalah piksel pelacak 1x1. Piksel remarketing memanggil domain Google negara
  // pengunjung, jadi ccTLD selain .co.id akan muncul di laporan; itu dibiarkan.
  "img-src 'self' data: blob: https://cdn.sanity.io https://images.unsplash.com https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://www.google.co.id https://www.facebook.com",
  // analytics.google.com ditulis terpisah: pola berbintang tidak mencakup host telanjangnya.
  "connect-src 'self' https://*.sanity.io https://www.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com https://ad.doubleclick.net https://stats.g.doubleclick.net",
  // Peta Google di /hubungi dan iframe noscript milik GTM.
  "frame-src https://www.google.com https://www.googletagmanager.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  // report-uri untuk Safari dan Firefox, report-to (lewat Reporting-Endpoints) untuk Chrome.
  "report-uri /api/csp-report",
  "report-to csp-endpoint",
  // Jangan tambahkan `upgrade-insecure-requests` selama kebijakan ini Report-Only: Chrome
  // mencatatnya sebagai error konsol di setiap halaman, dan audit Lighthouse ikut jatuh.
];

const SITE_CONTENT_SECURITY_POLICY = commonDirectives(SCRIPT_SRC_SITE).join("; ");
const STUDIO_CONTENT_SECURITY_POLICY = commonDirectives(SCRIPT_SRC_STUDIO).join("; ");

/**
 * Bagian yang sudah ditegakkan. Keempatnya tidak bergantung pada daftar host GTM atau peta,
 * jadi aman dipasang sebelum kebijakan penuh siap: situs ini tidak punya <base>, <object>,
 * atau <embed>; satu-satunya form ber-`action` adalah pencarian artikel ke /artikel; dan
 * frame-ancestors menggantikan X-Frame-Options yang sudah usang.
 *
 * Sengaja tanpa default-src, yang akan ikut membatasi semua jenis sumber. Dua kebijakan CSP
 * yang dikirim bersamaan berlaku sebagai irisan, jadi saat kebijakan penuh ditegakkan,
 * header ini cukup dihapus.
 */
const ENFORCED_CONTENT_SECURITY_POLICY = [
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** Header keamanan untuk semua rute; situs dan /studio cuma beda kebijakan CSP-nya. */
const securityHeaders = (contentSecurityPolicy: string) => [
  {
    key: "Content-Security-Policy-Report-Only",
    value: contentSecurityPolicy,
  },
  {
    key: "Content-Security-Policy",
    value: ENFORCED_CONTENT_SECURITY_POLICY,
  },
  // Nama endpoint harus sama dengan `report-to` di kebijakan.
  {
    key: "Reporting-Endpoints",
    value: 'csp-endpoint="/api/csp-report"',
  },
  // Jangan menebak tipe file dari isinya, supaya berkas yang menyamar sebagai gambar
  // tidak ikut dieksekusi sebagai script.
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Ke domain lain cukup kirim origin, path halaman form tidak ikut bocor.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  // Tanpa includeSubDomains: subdomain lain belum tentu HTTPS, dan HSTS akan membuatnya
  // tidak bisa dibuka sama sekali.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Versi Next.js tidak perlu diumumkan ke pemindai otomatis.
  poweredByHeader: false,
  images: {
    // Optimizer Next tidak dipakai: sharp di server cPanel memicu 508 (batas proses akun)
    // tiap cache kosong. Gambar public/ diperkecil saat build oleh
    // scripts/generate-image-variants.mjs dan dipilih loader ini; sampul Sanity dipotong
    // CDN Sanity (lib/sanity/loader.ts). Variannya selalu WebP, jadi masalah alpha dari
    // AVIF/JPEG optimizer lama tidak muncul lagi; wordmark transparan tetap `unoptimized`.
    loaderFile: "./lib/image-loader.ts",
    // 384 dan 480 untuk kartu IntentGrid (~176px di ponsel); tanpa keduanya kandidat
    // terkecil 640px.
    deviceSizes: [384, 480, 640, 828, 1080, 1280, 1920],
    imageSizes: [16, 32, 64, 128, 256],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
  async headers() {
    return [
      // Next memasang SEMUA aturan yang cocok, jadi aturan situs mengecualikan /studio.
      // Tanpa itu /studio menerima dua kebijakan Report-Only dan mengotori log pelanggaran.
      {
        source: "/studio/:path*",
        headers: securityHeaders(STUDIO_CONTENT_SECURITY_POLICY),
      },
      {
        source: "/((?!studio(?:/|$)).*)",
        headers: securityHeaders(SITE_CONTENT_SECURITY_POLICY),
      },
      // Tanpa `ico`: /favicon.ico juga diminta tanpa hash versi, jadi tidak boleh immutable.
      {
        source: "/:path*.(webp|png|jpg|jpeg|avif|svg)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
