export const WHATSAPP_NUMBER_DISPLAY = "+62 823-2808-0354";
export const WHATSAPP_NUMBER_INTL = "6282328080354";
// Langsung ke api.whatsapp.com, bukan wa.me — wa.me cuma pengalih yang singgah
// dulu di api.whatsapp.com sebelum membuka aplikasinya, dan jedanya terasa.
export const WHATSAPP_RESERVATION_URL = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER_INTL}`;

export const BUSINESS_ADDRESS = "Jl. Raya Pacul No.18B, Sibata, Mejasem Bar., Kec. Kramat, Kabupaten Tegal, Jawa Tengah 52181";
export const BUSINESS_ADDRESS_LINE_2 = "Kawasan Strategis, Indonesia";
export const BUSINESS_HOURS = "Senin - Minggu: 08:00 - 23:00 WIB";

/**
 * Jam buka yang sama dalam format openingHours schema.org, untuk JSON-LD saja.
 *
 * Terpisah dari BUSINESS_HOURS karena yang itu teks untuk dibaca pengunjung
 * (Footer, dan jawaban FAQ yang isinya sudah dikonfirmasi klien). Sebelumnya
 * JSON-LD ikut memakai teks itu, dan Google tidak bisa membaca "Senin - Minggu"
 * sebagai jam buka. Kalau jamnya berubah, ubah keduanya.
 */
export const OPENING_HOURS_SCHEMA = "Mo-Su 08:00-23:00";
export const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/cZaSmnPYXkbUyh2J7";
/**
 * Titik pin listing Google Maps di atas (!3d/!4d pada URL tujuannya), untuk
 * `geo` di JSON-LD. Kalau pinnya dipindah di Google Business Profile, ambil
 * ulang dari URL itu.
 */
export const BUSINESS_GEO = { latitude: -6.8887307, longitude: 109.1503639 };

/**
 * Kisaran harga untuk `priceRange` di JSON-LD, dibaca dari poster menu di
 * public/menu-kalih: termurah Espresso (15k), termahal Mix Platter Royal (57k),
 * belum termasuk pajak.
 * Harga menu tidak disimpan sebagai data di repo ini, jadi kalau posternya
 * diganti, cek ulang angka ini.
 */
export const PRICE_RANGE = "Rp15.000 - Rp57.000";

export const INSTAGRAM_URL = "https://www.instagram.com/kalih.signature/";
export const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61591835167127&locale=id_ID";
export const TIKTOK_URL = "https://www.tiktok.com/@kalih.signature";
export const GOFOOD_URL = "https://gofood.co.id/tegal/restaurant/kalih-signature-coffee-and-eatery-jl-raya-pacul-mejasem-tegal-0980e8df-eaff-4cb1-bbaa-f9fa88df3e99";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kalihcoffee.com";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/event", label: "Event" },
  { href: "/artikel", label: "Artikel" },
  { href: "/contact-us", label: "Contact Us" },
];
