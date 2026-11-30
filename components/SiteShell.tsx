import Script from "next/script";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import DeferredIconFont, { MATERIAL_SYMBOLS_URL } from "@/components/DeferredIconFont";
import AttributionCapture from "@/components/AttributionCapture";

/**
 * Container GTM. Nilai bawaannya cuma berlaku di build produksi, supaya `next dev` tidak
 * mencampur laporan dengan lalu lintas pengembangan. `||`, bukan `??`: Variable GitHub yang
 * belum diisi tetap terkirim sebagai string kosong.
 */
const GTM_ID =
  process.env.NEXT_PUBLIC_GTM_ID ||
  (process.env.NODE_ENV === "production" ? "GTM-K7DFR2MN" : "");

/*
 * GTM afterInteractive, bukan lazyOnload, walaupun lazyOnload menaikkan skor Lighthouse.
 * Selama jeda lazyOnload situs tidak mengukur apa pun: pengunjung iklan yang mendarat di
 * "/?gclid=..." lalu langsung pindah halaman kehilangan gclid/UTM sebelum Conversion Linker
 * sempat menyimpannya, dan konversinya tidak tersambung ke kampanye. Google Ads aktif, jadi
 * atribusi diutamakan. Kalau mau kembali ke lazyOnload, tangkap gclid dan UTM lebih dulu.
 */

/**
 * Navbar, footer, dan segala yang menempel di situs publik, terpisah dari `app/layout.tsx`
 * supaya Sanity Studio di /studio tidak ikut memakainya. Dipakai `app/(site)/layout.tsx` dan
 * `app/not-found.tsx` (yang berada di luar grup (site)).
 */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Font ikon diambil sedini mungkin; React menaikkan <link> ke <head> sendiri. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="preload" as="style" href={MATERIAL_SYMBOLS_URL} />
      {/* Setinggi mungkin: skrip inline ini jalan saat parser sampai ke sini, dan posisinya
          di pohon menentukan kapan permintaan font ikon berangkat. */}
      <DeferredIconFont />
      {GTM_ID && (
        <>
          <Script id="gtm-script" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');`}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        </>
      )}
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <FloatingWhatsApp />
      <ScrollReveal />
      <AttributionCapture />
    </>
  );
}
