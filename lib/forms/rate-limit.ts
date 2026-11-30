/**
 * Rate limit per IP di memori proses. App-nya satu proses Node persisten, jadi hitungannya
 * konsisten sampai deploy atau restart. Tujuannya menahan banjir submit yang menghabiskan
 * kuota email harian Apps Script; keamanannya dipegang shared secret di route dan Apps Script.
 */

import { alertOps } from "../ops-alert";

/** Satu jendela hitung: berapa banyak yang boleh lewat dalam rentang waktu. */
export type Bucket = { windowMs: number; max: number };

const MINUTE = 60 * 1000;

/** Jatah per jenis form per IP, terpisah supaya satu form tidak mengunci form lain. */
export const PER_FORM: Bucket = { windowMs: 10 * MINUTE, max: 5 };

/**
 * Pagu gabungan per IP lintas semua form. Tanpa ini tujuh kunci form x PER_FORM membuka
 * ribuan submit sehari per IP, padahal kuota MailApp cuma 100 (akun konsumen).
 *
 * Sengaja longgar: banyak pengunjung berbagi satu IP lewat CGNAT operator seluler, dan
 * yang tertahan tidak terlihat oleh siapa pun. Kalau perlu diturunkan, turunkan
 * PER_IP_DAILY dulu, bukan PER_IP_BURST.
 */
export const PER_IP_BURST: Bucket = { windowMs: 10 * MINUTE, max: 15 };

export const PER_IP_DAILY: Bucket = { windowMs: 24 * 60 * MINUTE, max: 60 };

/**
 * Query /artikel di luar yang dipakai bersama, per IP. Kata kunci dan nomor halaman ikut
 * menyusun kunci cache CDN Sanity, jadi nilai yang selalu berbeda tidak pernah kena cache
 * dan memakan kuota API. Keduanya dihitung, karena gerbang di satu parameter saja tinggal
 * dilewati lewat parameter lain.
 */
export const PER_ARTICLE_QUERY: Bucket = { windowMs: 10 * MINUTE, max: 60 };

/**
 * Laporan CSP per IP (app/api/csp-report). Yang ditahan pengulangan: halaman yang melanggar
 * melapor di tiap pemuatan dengan isi yang sama.
 */
export const PER_CSP_REPORT: Bucket = { windowMs: 10 * MINUTE, max: 20 };

/**
 * Langit-langit laporan CSP tanpa memandang IP. Pagu per IP dilewati saat IP tidak
 * diketahui; untuk form itu benar, tapi di sini log yang bisa dibanjiri kehilangan gunanya
 * sebagai dasar keputusan menegakkan CSP.
 */
export const PER_CSP_GLOBAL: Bucket = { windowMs: 10 * MINUTE, max: 500 };

/**
 * Ambang pengamatan lonjakan submit lintas semua IP. Cuma dicatat, tidak ditolak: pagu
 * gabungan yang menolak bisa dihabiskan dengan sengaja dan mematikan form untuk semua orang.
 *
 * Gunanya mendeteksi saat pagu per IP berhenti bekerja: semuanya bergantung pada X-Real-IP
 * yang ditulis proxy (lihat getClientIp), dan konfigurasi hosting bisa mengubah itu tanpa
 * satu baris kode pun berubah. 60 per jam masih di bawah kuota MailApp harian, jadi
 * peringatannya datang sebelum kuotanya habis.
 */
export const GLOBAL_FORM_SURGE: Bucket = { windowMs: 60 * MINUTE, max: 60 };

/**
 * Penyapuan entry kedaluwarsa baru jalan di atas MAX_TRACKED_KEYS, paling sering sekali per
 * SWEEP_INTERVAL_MS, supaya Map yang isinya masih aktif semua tidak ditelusuri tiap permintaan.
 */
const MAX_TRACKED_KEYS = 500;
const SWEEP_INTERVAL_MS = MINUTE;

/**
 * Langit-langit keras jumlah kunci per bucket. Jendela harian membuat jumlah kunci tumbuh
 * mengikuti IP unik sehari, dan penyapuan biasa tidak bisa membuang yang masih hidup.
 * Per bucket, bukan untuk seluruh Map: banjir pencarian atau laporan CSP tidak boleh bisa
 * mendorong keluar hitungan form seseorang.
 */
const HARD_KEYS_PER_BUCKET = MAX_TRACKED_KEYS * 10;

/** Bucket disimpan per entry: penyapuan perlu tahu jendela dan kelompok tiap kunci. */
const hits = new Map<string, { bucket: Bucket; times: number[] }>();

let lastSweep = 0;

/** Alamat internal jaringan sendiri; lihat pemakaiannya di getClientIp. */
function isPrivateAddress(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/i, "");
  return (
    /^10\./.test(v4) ||
    /^192\.168\./.test(v4) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(v4) ||
    /^127\./.test(v4) ||
    v4 === "::1" ||
    /^f[cd][0-9a-f]{2}:/i.test(v4)
  );
}

/** Cukup `get`, supaya bisa menerima Headers milik Request maupun hasil headers() Next. */
type HeaderReader = { get(name: string): string | null };

const WARN_INTERVAL_MS = 60 * MINUTE;

const lastWarned = new Map<string, number>();

/**
 * Peringatan yang sama paling sering sekali per jam, di log dan grup Telegram (alertOps
 * memakai kunci yang sama, jadi tidak dobel). Yang lewat sini kondisi yang bertahan, bukan
 * kejadian sekali, jadi diulang berkala: peringatan sekali seumur proses tenggelam di log
 * selama berminggu-minggu sampai deploy berikutnya.
 */
export function warnPeriodically(key: string, message: string): void {
  const now = Date.now();
  const previous = lastWarned.get(key);
  if (previous !== undefined && now - previous < WARN_INTERVAL_MS) return;

  lastWarned.set(key, now);
  console.error(message);
  alertOps(key, message, now);
}

/**
 * Alamat pengirim, atau null kalau tidak ada header penunjuk sama sekali.
 *
 * X-Real-IP didahulukan karena di server ini (diuji ke produksi 10 September 2026) proxy
 * menulisnya sendiri dan menimpa nilai kiriman, sedangkan X-Forwarded-For diteruskan mentah
 * dan bisa dikarang sepenuhnya. X-Forwarded-For cuma cadangan untuk host lain, dan memakainya
 * di sini memicu peringatan karena berarti konfigurasi proxy berubah.
 *
 * Kalau nanti dipasang CDN/WAF, X-Real-IP berubah jadi IP CDN: pindah ke header layanan itu
 * (mis. CF-Connecting-IP) setelah membuktikan header itu tidak bisa dikarang.
 *
 * null, bukan "unknown": kunci bersama membuat semua pengunjung berbagi satu jatah. Keputusan
 * saat null ada di pemanggil (lib/forms/handler.ts).
 */
export function getClientIp(request: Request): string | null {
  return getClientIpFromHeaders(request.headers);
}

export function getClientIpFromHeaders(headers: HeaderReader): string | null {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return null;

  warnPeriodically(
    "x-real-ip-hilang",
    "[rate-limit] X-Real-IP tidak ada, terpaksa memakai X-Forwarded-For. " +
      "Di server ini header itu diteruskan mentah dan bisa dikarang pengirim, " +
      "jadi rate limit per-IP praktis tidak menahan apa-apa. Periksa konfigurasi proxy."
  );

  const hops = forwarded
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);

  for (let i = hops.length - 1; i >= 0; i--) {
    if (!isPrivateAddress(hops[i])) return hops[i];
  }
  // Semua hop privat (biasanya akses dari jaringan lokal): pakai yang terkanan.
  return hops.length > 0 ? hops[hops.length - 1] : null;
}

/** Waktu percobaan terakhir pada sebuah entry, untuk mengurutkan yang paling basi. */
function lastHit(times: number[]): number {
  return times.length > 0 ? times[times.length - 1] : 0;
}

/** Buang entry yang seluruh waktunya sudah lewat jendelanya masing-masing. */
function sweepExpired(now: number): void {
  if (hits.size <= MAX_TRACKED_KEYS) return;

  // Jeda antar penyapuan dilewati begitu Map sebesar langit-langit keras: jeda itu untuk
  // menghemat kerja, bukan untuk membiarkan Map tumbuh. Dibandingkan dengan ukuran seluruh
  // Map supaya ambangnya tersentuh lebih awal; menyapu terlalu sering cuma buang waktu.
  if (hits.size <= HARD_KEYS_PER_BUCKET && now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;

  for (const [key, entry] of hits) {
    if (entry.times.every((time) => now - time >= entry.bucket.windowMs)) hits.delete(key);
  }

  // Sisanya masih hidup semua. Per bucket, yang dibuang yang paling lama tidak disentuh:
  // hitungan satu pengirim yang sudah lama diam kembali dari nol, jauh lebih ringan daripada
  // proses yang melayani seluruh situs kehabisan memori.
  const byBucket = new Map<Bucket, { key: string; lastHit: number }[]>();
  for (const [key, entry] of hits) {
    const item = { key, lastHit: lastHit(entry.times) };
    const group = byBucket.get(entry.bucket);
    if (group) group.push(item);
    else byBucket.set(entry.bucket, [item]);
  }

  for (const group of byBucket.values()) {
    if (group.length <= HARD_KEYS_PER_BUCKET) continue;
    group.sort((a, b) => a.lastHit - b.lastHit);
    for (const { key } of group.slice(0, group.length - HARD_KEYS_PER_BUCKET)) {
      hits.delete(key);
    }
  }
}

/**
 * Mencatat satu percobaan dan memberi tahu apakah kuncinya sudah lewat jatah. Yang sudah
 * lewat jatah tidak ikut dicatat, jadi array-nya tidak bisa tumbuh melewati `bucket.max`.
 */
export function isRateLimited(key: string, bucket: Bucket): boolean {
  const now = Date.now();
  const existing = hits.get(key);
  const times = (existing?.times ?? []).filter((time) => now - time < bucket.windowMs);

  if (times.length >= bucket.max) {
    // Tanpa sweepExpired: cabang ini tidak pernah menambah kunci baru.
    hits.set(key, { bucket, times });
    return true;
  }

  times.push(now);
  hits.set(key, { bucket, times });
  sweepExpired(now);

  return false;
}

/**
 * Mencatat satu submit ke hitungan gabungan dan memperingatkan selama lonjakan berlangsung.
 * Tidak mengembalikan apa pun karena pemanggil tidak punya keputusan untuk diambil; lihat
 * GLOBAL_FORM_SURGE.
 */
export function warnOnGlobalFormSurge(): void {
  if (!isRateLimited("global:form", GLOBAL_FORM_SURGE)) return;

  warnPeriodically(
    "lonjakan-form-global",
    `[rate-limit] lebih dari ${GLOBAL_FORM_SURGE.max} submit form dalam satu jam, ` +
      "jauh di atas pemakaian wajar situs ini. Kalau tidak sedang ada kampanye, " +
      "periksa apakah X-Real-IP masih ditulis proxy sendiri: header yang bisa dikarang " +
      "membuat seluruh pagu per-IP berhenti menahan apa pun (lihat getClientIp). " +
      "Submit-nya sengaja tidak ditolak, supaya form tidak mati untuk pengunjung yang wajar."
  );
}
