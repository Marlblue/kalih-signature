/**
 * Format tanggal untuk kartu dan halaman artikel.
 *
 * Sanity menyimpan waktu dalam UTC, sementara pembacanya ada di Indonesia —
 * jadi zona waktunya dikunci ke Asia/Jakarta supaya artikel yang terbit malam
 * hari tidak tampil mundur sehari di server yang berjalan di zona lain.
 */

const TIME_ZONE = "Asia/Jakarta";

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

/** "28 Agustus 2026" */
export function formatArticleDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** en-CA dipilih karena keluarannya sudah berbentuk YYYY-MM-DD, sama dengan input date. */
const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

/**
 * Apakah tanggal "YYYY-MM-DD" belum lewat, dihitung dengan jam Jakarta.
 *
 * Diberi kelonggaran satu hari ke belakang. Batas di formnya dihitung dari jam
 * perangkat pengunjung, jadi pengunjung yang zona waktunya di belakang WIB
 * (misalnya sedang di luar negeri) masih melihat "hari ini" yang bagi server
 * sudah kemarin. Tanpa kelonggaran itu, tanggal yang diizinkan browser mereka
 * ditolak server dengan pesan yang tidak menyebut tanggalnya.
 *
 * Perbandingan string cukup karena kedua sisi berbentuk YYYY-MM-DD.
 */
export function isNotPastDate(value: string, now: Date = new Date()): boolean {
  const yesterday = new Date(now.getTime() - DAY * 1000);
  return value >= isoDateFormatter.format(yesterday);
}

/**
 * "12 jam lalu" — Intl.RelativeTimeFormat sengaja tidak dipakai karena
 * hasilnya "12 jam yang lalu", lebih panjang dari yang muat di kartu.
 */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.floor((now.getTime() - new Date(iso).getTime()) / 1000);

  // Artikel yang dijadwalkan ke depan tetap dibaca sebagai baru, bukan minus.
  if (seconds < MINUTE) return "baru saja";
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)} menit lalu`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)} jam lalu`;

  const days = Math.floor(seconds / DAY);
  if (days < 7) return `${days} hari lalu`;
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`;
  if (days < 365) return `${Math.floor(days / 30)} bulan lalu`;
  return `${Math.floor(days / 365)} tahun lalu`;
}
