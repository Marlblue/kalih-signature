/**
 * Kapan tampilan Ramadhan dan Lebaran menyala. Halaman yang memakainya dirender ulang berkala
 * (`revalidate`), jadi pergantiannya terjadi sendiri tanpa deploy.
 *
 * Tambahkan satu baris setiap tahun setelah SKB libur nasional terbit (biasanya September).
 * Ditulis tangan, bukan dihitung dari kalender Hijriah: hasil hitungan bisa meleset sehari dari
 * ketetapan pemerintah, dan masa tampilnya memang keputusan kita. Semua tanggal WIB, inklusif.
 */
export type Musim = {
  hijriah: number;
  ramadhan: {
    /** Sejak kapan tautan ke /ramadhan muncul di /hubungi (kalau RAMADHAN_TAYANG sudah true). */
    promosiMulai: string;
    mulai: string;
    selesai: string;
  };
  lebaran: {
    mulai: string;
    selesai: string;
    /**
     * Satu kalimat soal jam buka atau libur selama Lebaran. Selama kosong, jam buka biasa tidak
     * ditampilkan di samping ucapan: lebih baik diam daripada menjanjikan jam yang salah.
     */
    kabarJam?: string;
  };
};

// 2027: Muhammadiyah berlebaran 9 Maret, libur nasional 10-11 Maret. Ucapan sengaja tidak
// dimulai sebelum tanggal 9, karena 8 Maret itu Nyepi.
export const MUSIM: Musim[] = [
  {
    hijriah: 1448,
    ramadhan: { promosiMulai: "2027-01-08", mulai: "2027-02-08", selesai: "2027-03-09" },
    lebaran: { mulai: "2027-03-09", selesai: "2027-03-21" },
  },
];

const HARI_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" menurut jam WIB. Bentuk ini bisa dibandingkan sebagai teks biasa. */
export function tanggalWib(sekarang: Date = new Date()): string {
  return new Date(sekarang.getTime() + (7 / 24) * HARI_MS).toISOString().slice(0, 10);
}

/**
 * Musim Lebaran yang sedang berjalan, atau null di hari biasa.
 *
 * `paksa` dari env TEMA_LEBARAN: "nyala" untuk melihatnya di luar tanggalnya, "mati" untuk
 * memadamkannya tanpa deploy. Nilai lain diabaikan supaya salah ketik tidak mengubah situs.
 */
export function lebaranAktif(
  sekarang: Date = new Date(),
  paksa: string | undefined = process.env.TEMA_LEBARAN
): Musim | null {
  if (paksa === "mati") return null;
  const hariIni = tanggalWib(sekarang);
  if (paksa === "nyala") {
    return MUSIM.find(({ lebaran }) => hariIni <= lebaran.selesai) ?? MUSIM[MUSIM.length - 1];
  }
  return (
    MUSIM.find(({ lebaran }) => lebaran.mulai <= hariIni && hariIni <= lebaran.selesai) ?? null
  );
}

/** Musim yang Ramadhannya belum lewat, atau null kalau reservasinya sudah tutup. */
export function ramadhanBerikutnya(sekarang: Date = new Date()): Musim | null {
  const hariIni = tanggalWib(sekarang);
  return MUSIM.find(({ ramadhan }) => hariIni <= ramadhan.selesai) ?? null;
}

/** Musim yang sedang dalam masa promosi Ramadhan, untuk tautan di /hubungi. */
export function promosiRamadhan(sekarang: Date = new Date()): Musim | null {
  const musim = ramadhanBerikutnya(sekarang);
  return musim && musim.ramadhan.promosiMulai <= tanggalWib(sekarang) ? musim : null;
}
