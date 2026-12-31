/**
 * Saklar jalur "Pesan langsung ke Kalih" di /hubungi. Selama false, bagian Pesan Antar tetap
 * tampil tapi tinggal lewat GoFood.
 *
 * Nyalakan setelah dua hal beres: klien memastikan Kalih mengantar sendiri, dan pesan-form.gs
 * yang baru sudah ditempel dan di-deploy di Apps Script. Versi lamanya belum mengenal
 * "pesan-antar", jadi setiap pesanan akan ditolak.
 */
export const PESAN_LANGSUNG_TAYANG: boolean = false;

export type KategoriSaran = { nama: string; foto: string; menu: string[] };

/**
 * Saran nama menu, supaya pesanan umum tinggal ditekan. Bukan daftar lengkap dan tanpa harga:
 * menu Kalih cuma ada sebagai gambar halaman, dan salinan lengkapnya di sini akan basi diam-diam
 * begitu posternya diganti. Yang tidak ada di sini diketik pengunjung sendiri.
 *
 * Diambil dari `alt` poster di components/MenuPosterGallery.tsx (dijaga pesan-antar.test.ts).
 * Nama yang di posternya punya lebih dari satu varian sengaja dilewati (Tongseng ayam atau
 * kambing, Churros classic atau vanilla): admin tetap harus bertanya ulang, dan harganya beda.
 */
export const SARAN_MENU: KategoriSaran[] = [
  {
    nama: "Makanan",
    foto: "/images-gallery/f1.1.webp",
    menu: [
      "Nasi Goreng Spesial",
      "Mie Goreng",
      "Tom Yum",
      "Katana Spicy",
      "Chicken Mushroom Japanese",
      "Balinese Sambal",
      "Dori Bento",
      "Creamy Carbonara",
      "Aglio Olio",
      "Texas Chicken Steak",
      "Chicken Steak BBQ",
    ],
  },
  {
    nama: "Minuman",
    foto: "/images-gallery/c1.1.webp",
    menu: [
      "Thai Tea",
      "Lychee Tea",
      "Kalih Pokat",
      "Berrycano",
      "Americano Peach",
      "Nanas Berawan",
      "Summer Cloud",
      "Matcha Latte",
      "Matcha Praline",
      "Choco Mint Latte",
      "Greentea Cookies",
      "Red Velvet",
      "Taro",
      "Happy Avocado",
      "Dragon Boost",
    ],
  },
  {
    nama: "Camilan",
    foto: "/images-gallery/f5.webp",
    menu: ["Mix Platter Royal", "French Fries", "Potato Wedges", "Spicy Chicken Wing", "Chocotella Toast"],
  },
];

export type ItemPesanan = { nama: string; jumlah: number };

export const JUMLAH_MAKS = 99;
export const NAMA_MENU_MAKS = 60;
export const CATATAN_MAKS = 200;
/** Sama dengan maxLength `order` di app/api/pesan/route.ts. */
export const PESANAN_MAKS = 1000;

export const rapikan = (teks: string) => teks.trim().replace(/\s+/g, " ");

/**
 * Pesanan jadi satu teks untuk field `order`, satu menu per baris. Diawali angka, bukan "-",
 * karena Google Sheets membaca sel yang diawali tanda itu sebagai rumus.
 */
export function susunPesanan(items: ItemPesanan[], catatan: string): string {
  const baris = items.map((item) => `${item.jumlah}x ${item.nama}`);
  const isiCatatan = rapikan(catatan);
  if (isiCatatan) baris.push(`Catatan: ${isiCatatan}`);
  return baris.join("\n");
}

/** Browser mengirim tiap baris baru sebagai CRLF, jadi server menghitungnya dua karakter. */
export const panjangTerkirim = (teks: string) => teks.replace(/\n/g, "\r\n").length;
