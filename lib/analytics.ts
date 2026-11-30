/**
 * Sinyal konversi untuk Google Tag Manager: event yang dikirim hanya setelah server
 * mengonfirmasi lead tersimpan. Trigger generik GTM tidak bisa membedakan itu (Form
 * Submission menyala juga untuk submit yang ditolak, dan WhatsApp dibuka lewat window.open),
 * sehingga CPA di laporan iklan tidak bisa dipercaya.
 *
 * Cuma jenis form yang dikirim. Nama, nomor telepon, dan email tidak boleh masuk dataLayer:
 * isinya dibaca semua tag di container, termasuk piksel pihak ketiga.
 */

/**
 * Nilai `form_type` yang terlihat di GTM. Daftar tertutup supaya trigger dan laporan bisa
 * mengandalkan ejaannya, dan supaya "kolaborasi" KOL dan homepage tetap terbedakan.
 */
export type LeadForm =
  | "kontak"
  | "event"
  | "kolaborasi-homepage"
  | "newsletter"
  | "kolaborasi-kol"
  | "komunitas"
  | "legal-clinic"
  | "vendor";

/** Nama event yang dipasang sebagai Custom Event trigger di GTM. */
export const LEAD_EVENT = "lead_submit_success";

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

/**
 * Dipanggil hanya setelah server mengonfirmasi datanya tersimpan. Aman sebelum GTM selesai
 * dimuat: GTM memproses isi dataLayer yang sudah menumpuk.
 *
 * `eventId` (submissionId, UUID acak) dikirim sebagai `event_id` supaya Meta bisa
 * menyatukan Lead dari Pixel dan dari Conversions API; tanpa itu satu lead terhitung dua
 * kali. Baru berguna kalau Data Layer Variable `event_id` dipetakan ke kolom Event ID tag
 * Pixel dan CAPI di GTM.
 */
export function trackLead(form: LeadForm, eventId?: string | null): void {
  const target = window as DataLayerWindow;
  target.dataLayer ??= [];
  target.dataLayer.push({ event: LEAD_EVENT, form_type: form, ...(eventId && { event_id: eventId }) });
}
