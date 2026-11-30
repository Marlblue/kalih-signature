import { COMMUNITY_SCRIPT_URL } from "@/lib/forms/env";
import { handleFormSubmission } from "@/lib/forms/handler";
import { NAME_PATTERN, PHONE_ID_PATTERN, type FieldRules } from "@/lib/forms/validate";

/**
 * Jumlah anggota/peserta: angka polos, sesuai input number di form.
 *
 * Dimulai dari 1-9 supaya "0" (dan "000") ikut ditolak: input di
 * HubungiCommunityForm.tsx memakai min={1}, jadi tanpa itu komunitas beranggota
 * nol lolos lewat POST langsung dan masuk Sheet sebagai baris yang tidak bisa
 * ditindaklanjuti.
 */
const COUNT_PATTERN = /^[1-9]\d{0,5}$/;

const RULES: FieldRules = {
  communityName: { required: true, minLength: 3, maxLength: 80 },
  social: { required: true, minLength: 3, maxLength: 100 },
  domicile: { required: true, minLength: 3, maxLength: 60 },
  members: { required: true, pattern: COUNT_PATTERN },
  // Kategori dan bentuk kolaborasi bisa jadi teks bebas ketika pengaju memilih
  // "Lainnya" (client menukarnya sebelum submit), jadi hanya panjangnya dibatasi.
  category: { required: true, minLength: 3, maxLength: 60 },
  picName: { required: true, minLength: 3, maxLength: 60, pattern: NAME_PATTERN },
  phone: { required: true, pattern: PHONE_ID_PATTERN },
  // Harus tetap sinkron dengan textarea di HubungiCommunityForm.tsx.
  activity: { required: true, minLength: 10, maxLength: 1000 },
  participants: { required: true, pattern: COUNT_PATTERN },
  eventDate: { maxLength: 10, pattern: /^\d{4}-\d{2}-\d{2}$/ },
  collabType: { required: true, minLength: 3, maxLength: 60 },
  concept: { required: true, minLength: 10, maxLength: 1000 },
};

export async function POST(request: Request) {
  return handleFormSubmission(request, {
    label: "komunitas",
    scriptUrl: COMMUNITY_SCRIPT_URL,
    thankYou: "komunitas",
    rules: RULES,
  });
}
