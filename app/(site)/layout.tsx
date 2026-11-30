import type { Metadata } from "next";
import SiteShell from "@/components/SiteShell";
import {
  BUSINESS_ADDRESS,
  BUSINESS_GEO,
  FACEBOOK_URL,
  GOOGLE_MAPS_URL,
  INSTAGRAM_URL,
  OPENING_HOURS_SCHEMA,
  PRICE_RANGE,
  SITE_URL,
  TIKTOK_URL,
  WHATSAPP_NUMBER_DISPLAY,
} from "@/lib/constants";
import { serializeJsonLd } from "@/lib/json-ld";

const TITLE = "Kalih Signature | Cafe, Working Space & Meeting Room Premium di Tegal";
const DESCRIPTION =
  "Kalih Signature: Cafe Tegal premium dengan Working Space Tegal terbaik, Meeting Room Tegal profesional, rooftop eksklusif, dan area ramah keluarga.";

/**
 * Metadata situs duduk di sini, bukan di layout akar, supaya /studio tidak
 * mewarisi judul dan kartu OpenGraph kafe: yang dipakai di sana adalah
 * metadata bawaan next-sanity. `metadataBase` tetap di layout akar karena
 * dibutuhkan semua rute untuk mengubah URL relatif jadi absolut.
 */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "Kalih Signature",
    images: [{ url: "/images-hero/hero-v2.webp", width: 1967, height: 800 }],
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/images-hero/hero-v2.webp"],
  },
};

const LOCAL_BUSINESS_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  name: "Kalih Signature",
  image: `${SITE_URL}/images-hero/hero-v2.webp`,
  logo: `${SITE_URL}/logos-navbar/kalih-logo-square.png`,
  url: SITE_URL,
  telephone: WHATSAPP_NUMBER_DISPLAY,
  address: {
    "@type": "PostalAddress",
    streetAddress: BUSINESS_ADDRESS,
    // Kota dan kode pos ditulis sebagai properti sendiri walau sudah termuat di
    // streetAddress: Google membaca lokasi bisnis dari properti ini, bukan
    // dengan mengurai teks alamat.
    addressLocality: "Kabupaten Tegal",
    postalCode: "52181",
    addressRegion: "Jawa Tengah",
    addressCountry: "ID",
  },
  // Jenis masakan, bukan jenis tempat (itu sudah diwakili @type). Nilainya
  // diambil dari kategori menu: kopi dan Western Dishes.
  servesCuisine: ["Coffee", "Western"],
  openingHours: OPENING_HOURS_SCHEMA,
  // Mengikat situs ini ke profil Google Maps dan akun sosial yang sama, supaya
  // Google tidak memperlakukannya sebagai entitas terpisah dari listing GBP.
  geo: { "@type": "GeoCoordinates", ...BUSINESS_GEO },
  hasMap: GOOGLE_MAPS_URL,
  priceRange: PRICE_RANGE,
  sameAs: [INSTAGRAM_URL, TIKTOK_URL, FACEBOOK_URL],
};

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(LOCAL_BUSINESS_JSON_LD) }}
      />
      <SiteShell>{children}</SiteShell>
    </>
  );
}
