/**
 * Saklar tayang halaman /ramadhan. Selama false, halamannya bisa dibuka lewat alamatnya untuk
 * ditinjau klien, tapi tidak ditautkan, tidak masuk sitemap, dan meminta mesin pencari tidak
 * mengindeksnya.
 *
 * Sebelum diubah ke true: isi MENU_RAMADHAN serta `isi` dan `harga` tiap paket dari klien.
 */
export const RAMADHAN_TAYANG: boolean = false;

export type PaketRamadhan = {
  nama: string;
  untuk: string;
  /** Isi paket per baris. Kosong selama belum diputuskan klien. */
  isi: string[];
  /** Misalnya "Rp75.000 per orang". null = pengunjung diarahkan bertanya ke admin. */
  harga: string | null;
};

// Tiga bentuk rombongan yang memang sudah dilayani Kalih, bukan paket resmi: isi dan harganya
// belum ada dari klien, jadi sengaja tidak dikarang.
export const PAKET_RAMADHAN: PaketRamadhan[] = [
  { nama: "Meja Keluarga", untuk: "Berbuka bersama keluarga atau teman dekat.", isi: [], harga: null },
  { nama: "Rombongan", untuk: "Alumni, kantor, atau komunitas yang datang bersama.", isi: [], harga: null },
  { nama: "Acara Privat", untuk: "Satu area untuk acara Anda sendiri.", isi: [], harga: null },
];

export type TempatRamadhan = { nama: string; teks: string; src: string; alt: string; posisi?: string };

// Kapasitas cuma ditulis untuk meeting room, satu-satunya yang angkanya sudah dipublikasikan
// (components/WorkMeeting.tsx).
export const TEMPAT_RAMADHAN: TempatRamadhan[] = [
  {
    nama: "Rooftop",
    teks: "Rumput, bangku kayu, dan rangkaian lampu gantung di atasnya.",
    src: "/ramadhan/rooftop-nyala-v1.webp",
    alt: "Rooftop Kalih Signature waktu magrib dengan lampu gantung menyala",
    posisi: "object-[78%_50%]",
  },
  {
    nama: "Taman",
    teks: "Duduk di bawah pohon sejak sore, sementara anak-anak main di kids area.",
    src: "/images-gallery/a4.4.webp",
    alt: "Taman Kalih Signature dengan pohon rindang dan kursi lipat",
  },
  {
    nama: "Meeting room",
    teks: "Ruang tertutup sampai 20 orang, untuk kantor atau keluarga besar.",
    src: "/images-intent/meeting.webp",
    alt: "Meeting room Kalih Signature dengan meja kayu panjang",
    posisi: "object-[50%_70%]",
  },
  {
    nama: "Ruang dalam",
    teks: "Sofa dan meja kayu di balik kaca besar yang menghadap taman.",
    src: "/images-gallery/a4.5.webp",
    alt: "Ruang dalam Kalih Signature dengan sofa hijau dan meja kayu",
  },
];

/** Pilihan kelima di form, tanpa kartu foto. */
export const TEMPAT_BELUM_TAHU = "Belum tahu";

/** Menu khusus Ramadhan. Kosong = halaman cuma menampilkan pilihan dari menu harian. */
export const MENU_RAMADHAN: { nama: string; keterangan?: string }[] = [];

export type FotoHidangan = {
  src: string;
  lebar: number;
  tinggi: number;
  /** Hidangan di foto itu dari kiri ke kanan, persis seperti ejaannya di `menu`. */
  nama: string[];
};

/**
 * Pilihan dari menu harian (poster di components/MenuPosterGallery.tsx), dikelompokkan menurut
 * apa yang dicari orang saat berbuka. Tanpa harga: harga menu tidak disimpan sebagai data di
 * repo ini, dan salinan di sini akan basi begitu posternya diganti.
 *
 * Fotonya dipotong dari poster itu juga (scripts/ramadhan-menu.py), jadi nama dan gambarnya
 * cocok. Yang tidak berfoto tertutup hidangan lain atau tulisan di posternya.
 */
export const PILIHAN_BERBUKA: { judul: string; menu: string[]; foto: FotoHidangan[] }[] = [
  {
    judul: "Yang segar dulu",
    menu: ["Summer Cloud", "Lychee Tea", "Thai Tea", "Nanas Berawan"],
    foto: [{ src: "/ramadhan/menu-summer-cloud-v1.webp", lebar: 440, tinggi: 554, nama: ["Summer Cloud"] }],
  },
  {
    judul: "Yang hangat dan berkuah",
    menu: ["Katana Spicy", "Tongseng", "Tom Yum"],
    foto: [
      { src: "/ramadhan/menu-katana-spicy-v1.webp", lebar: 640, tinggi: 520, nama: ["Katana Spicy"] },
      { src: "/ramadhan/menu-kuah-v1.webp", lebar: 900, tinggi: 810, nama: ["Tongseng", "Tom Yum"] },
    ],
  },
  {
    judul: "Yang dimakan ramai-ramai",
    menu: ["Mix Platter Royal", "Spicy Chicken Wing", "Potato Wedges"],
    foto: [{ src: "/ramadhan/menu-mix-platter-v1.webp", lebar: 760, tinggi: 528, nama: ["Mix Platter Royal"] }],
  },
  {
    judul: "Yang manis belakangan",
    menu: ["Churros", "Chocotella Toast", "Banana Pop"],
    foto: [
      { src: "/ramadhan/menu-churros-v1.webp", lebar: 512, tinggi: 401, nama: ["Churros"] },
      { src: "/ramadhan/menu-chocotella-toast-v1.webp", lebar: 476, tinggi: 369, nama: ["Chocotella Toast"] },
    ],
  },
];
