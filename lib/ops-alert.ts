/**
 * Pemberitahuan ke grup tim lewat OPS_ALERT_WEBHOOK_URL, supaya kegagalan form tidak cuma
 * tercatat di log Passenger yang jarang dibuka. Sengaja bukan lewat Apps Script atau
 * MailApp, karena justru keduanya yang sering dilaporkan gagal. Kosong = fitur ini mati.
 *
 * Body memuat `text` (Telegram sendMessage, Slack) dan `content` (Discord) sekaligus.
 * Webhook yang sama dipakai workflow GitHub dan rekap harian Apps Script, jadi satu grup
 * menerima semua kabar operasional situs.
 */

/**
 * Jeda per kunci. Kegagalan seperti secret yang tidak cocok berulang di tiap submit sampai
 * diperbaiki; satu pesan per jam cukup tanpa membuat grupnya dibisukan.
 */
export const ALERT_INTERVAL_MS = 60 * 60 * 1000;

/** Batas tunggu webhook. Pemberitahuan tidak boleh ikut menahan proses lain. */
const WEBHOOK_TIMEOUT_MS = 5_000;

/**
 * Pagu notifikasi lead lintas semua form. Tiap lead layak satu pesan, tapi banjir submit
 * palsu (kalau rate limit per IP tertembus) tidak boleh membuat grupnya dibisukan, termasuk
 * untuk alert yang penting. 30 per jam jauh di atas lead yang wajar.
 */
export const LEAD_NOTIFY_CAP = { windowMs: 60 * 60 * 1000, max: 30 };

/**
 * Nama form yang terbaca manusia, dikunci dengan label yang dipakai
 * handleParsedForm. Label yang tidak ada di sini tetap dikirim apa adanya,
 * supaya form baru yang lupa didaftarkan masih terlihat, bukan hilang.
 */
const FORM_NAMES: Record<string, string> = {
  kolaborasi: "Kolaborasi KOL (/hubungi/kolaborasi)",
  komunitas: "Kolaborasi komunitas (/hubungi/komunitas)",
  "legal-clinic": "Pendaftaran Legal Clinic",
  vendor: "Pendaftaran vendor partner (/vendor)",
  "pesan:kontak": "Pesan kontak (/contact-us)",
  "pesan:event": "Inquiry event (/event)",
  "pesan:kolaborasi": "Kolaborasi dari homepage",
  "pesan:newsletter": "Pendaftar newsletter",
};

/**
 * Kuncinya dibentuk dari jenis masalah dan label form, jadi jumlahnya terbatas
 * pada kombinasi yang ada di kode (belasan), bukan tumbuh mengikuti pengunjung.
 */
const lastSent = new Map<string, number>();

/** Waktu kirim notifikasi lead dalam jendela LEAD_NOTIFY_CAP, paling banyak `max` entri. */
let leadTimes: number[] = [];

/**
 * Mengirim satu pesan ke webhook tanpa menunggu dan tanpa pernah melempar, supaya pengunjung
 * form tidak ikut menunggu atau gagal. Proses Node-nya persisten, jadi fetch yang jalan
 * setelah respons terkirim tetap selesai.
 *
 * `next dev` tidak mengirim apa pun: .env.local berisi webhook produksi, dan submit uji coba
 * tidak boleh masuk ke grup sebagai lead.
 */
function postToWebhook(text: string): boolean {
  const url = process.env.OPS_ALERT_WEBHOOK_URL;
  if (!url || process.env.NODE_ENV === "development") return false;

  const body = `[kalihcoffee.com] ${text}`;
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: body, content: body }),
    signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
  })
    .then((response) => {
      if (!response.ok) {
        console.error(`[ops-alert] webhook membalas HTTP ${response.status}, pemberitahuan tidak terkirim`);
      }
    })
    .catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : "network error";
      console.error(`[ops-alert] webhook tidak bisa dihubungi: ${reason}`);
    });

  return true;
}

/**
 * Mengirim peringatan kalau webhook-nya diisi dan kunci yang sama belum dikirim
 * dalam ALERT_INTERVAL_MS terakhir. Mengembalikan true kalau pengiriman dimulai.
 */
export function alertOps(key: string, message: string, now: number = Date.now()): boolean {
  const previous = lastSent.get(key);
  if (previous !== undefined && now - previous < ALERT_INTERVAL_MS) return false;
  if (!postToWebhook(message)) return false;

  lastSent.set(key, now);
  return true;
}

/**
 * Asal kunjungan yang boleh ikut di notifikasi lead. Hanya ini: parameter
 * kampanye tidak mengenali siapa pun, sementara isian form (nama, nomor
 * WhatsApp, email, cerita masalah hukum di Legal Clinic) tidak boleh keluar ke
 * layanan pihak ketiga seperti Telegram. Yang perlu detailnya membuka Sheet.
 */
export type LeadSource = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  gclid?: string;
  fbclid?: string;
};

function describeSource(source: LeadSource): string {
  const campaign = [source.utm_source, source.utm_medium, source.utm_campaign]
    .filter(Boolean)
    .join(" / ");
  const clicks = [source.gclid && "klik iklan Google", source.fbclid && "klik iklan Meta"].filter(Boolean);
  const parts = [campaign, ...clicks].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "tanpa parameter kampanye (organik atau langsung)";
}

/**
 * Memberitahu grup bahwa satu lead baru benar-benar tersimpan di Sheet.
 *
 * Dipanggil hanya setelah Apps Script menjawab berhasil dan bukan kiriman ulang,
 * jadi hitungannya sama dengan baris di Sheet. Tidak menggantikan email
 * notifikasi dari Apps Script; keduanya jalan berdampingan, dan yang ini tetap
 * masuk saat kuota MailApp habis.
 */
export function notifyLead(label: string, source: LeadSource, now: number = Date.now()): boolean {
  leadTimes = leadTimes.filter((time) => now - time < LEAD_NOTIFY_CAP.windowMs);
  if (leadTimes.length >= LEAD_NOTIFY_CAP.max) {
    alertOps(
      "notifikasi-lead-dijeda",
      `Lebih dari ${LEAD_NOTIFY_CAP.max} lead dalam satu jam, notifikasi lead dijeda sementara. ` +
        "Kalau tidak sedang ada kampanye besar, periksa isi Sheet: bisa jadi banjir submit palsu.",
      now
    );
    return false;
  }

  const name = FORM_NAMES[label] ?? label;
  if (!postToWebhook(`Lead baru: ${name}. Sumber: ${describeSource(source)}. Detailnya di Sheet.`)) {
    return false;
  }

  leadTimes.push(now);
  return true;
}

/** Hanya untuk tes: melupakan semua riwayat kiriman. */
export function resetOpsAlertsForTest(): void {
  lastSent.clear();
  leadTimes = [];
}
