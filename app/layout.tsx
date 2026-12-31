import type { Metadata } from "next";
import localFont from "next/font/local";
import { SITE_URL } from "@/lib/constants";
import "./globals.css";

// Kedua font disimpan di repo (subset latin dari Google Fonts, lisensi OFL), bukan
// next/font/google: varian google mengunduh font saat `next build`, dan deploy 30 Oktober 2026
// gagal karena runner tidak bisa menjangkau Google Fonts. Karakter di luar latin jatuh ke font
// cadangan.
//
// Hanken Grotesk berupa variable font: satu berkas menutupi 400–700.
const hankenGrotesk = localFont({
  variable: "--font-hanken-grotesk",
  src: "./fonts/hanken-grotesk-latin.woff2",
  weight: "400 700",
  style: "normal",
});

// Inter "optional", bukan "swap": pertukaran font cadangan ke Inter menggeser menu navbar
// yang rata kanan beberapa piksel setelah tampil. Dengan optional, Inter cuma dipakai kalau
// sudah siap sebelum teks pertama digambar (hampir selalu, karena di-preload), dan tidak
// pernah ditukar di tengah jalan.
//
// Hanken Grotesk sengaja tetap swap: font judul bagian dari brand, dan dengan optional
// pengunjung pertama di koneksi lambat bisa melihat seluruh judul dalam Arial. Geseran kecil
// lebar judul adalah harga yang disengaja.
const inter = localFont({
  variable: "--font-inter",
  src: "./fonts/inter-400-latin.woff2",
  weight: "400",
  style: "normal",
  display: "optional",
});

/**
 * Layout akar cuma kerangka `<html>`/`<body>`. Navbar, footer, GTM, JSON-LD, dan tombol
 * WhatsApp ada di `app/(site)/layout.tsx`, karena /studio juga berada di bawah layout akar dan
 * tidak boleh ikut memakainya. `metadataBase` tetap di sini karena berlaku untuk semua rute,
 * termasuk robots.ts dan sitemap.ts.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Jangan tulis <link rel="icon"> sendiri: Next memasangnya dari berkas ikon di app/
    // lengkap dengan hash isi di URL-nya. Tanpa hash, ikon yang diganti tidak pernah sampai
    // ke pengunjung lama karena .png dikirim `immutable` setahun (next.config.ts).
    //
    // suppressHydrationWarning: skrip DeferredIconFont memasang kelas "icons-ready" di <html>,
    // dan kalau font ikonnya datang dari cache itu terjadi sebelum hidrasi.
    <html suppressHydrationWarning lang="id" data-scroll-behavior="smooth" className={`${hankenGrotesk.variable} ${inter.variable} scroll-smooth h-full`}>
      <body className="min-h-full flex flex-col bg-background text-on-surface font-body antialiased selection:bg-primary selection:text-white">
        {children}
      </body>
    </html>
  );
}
