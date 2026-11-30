import { LEGAL_CLINIC_SCRIPT_URL, LEGAL_CLINIC_SUBMITTED_COOKIE } from "@/lib/forms/env";
import { handleParsedForm, readFormSubmission } from "@/lib/forms/handler";
import {
  EMAIL_PATTERN,
  NAME_PATTERN,
  PHONE_ID_PATTERN,
  isBotSubmission,
  type FieldRules,
} from "@/lib/forms/validate";

// Kategori bisa berupa pilihan dari daftar atau teks bebas ketika pendaftar
// memilih "Lainnya" (client menukarnya sebelum submit), jadi yang dibatasi
// hanya panjangnya.
const RULES: FieldRules = {
  name: { required: true, minLength: 3, maxLength: 60, pattern: NAME_PATTERN },
  phone: { required: true, pattern: PHONE_ID_PATTERN },
  email: { maxLength: 80, pattern: EMAIL_PATTERN },
  domicile: { required: true, minLength: 3, maxLength: 60 },
  category: { required: true, minLength: 3, maxLength: 60 },
  // Tanpa minLength: sebagian pendaftar memang bisa merangkum masalahnya dalam
  // satu kalimat pendek, dan minimum 20 karakter sebelumnya menahan mereka di
  // form. Harus tetap sinkron dengan textarea di LegalClinicForm.tsx.
  message: { required: true, maxLength: 1500 },
  consent: { required: true, pattern: /^Ya$/ },
};

const SUBMITTED_COOKIE_MAX_AGE_SECONDS = 600;

export async function POST(request: Request) {
  // Form-nya dibaca di sini, bukan diserahkan ke handleFormSubmission, karena
  // cookie di bawah tidak boleh ikut terpasang untuk submit yang terjaring
  // honeypot: jalur itu sengaja membalas ok:true supaya bot tidak belajar
  // jebakannya ketahuan, jadi status 200 saja tidak cukup untuk membedakannya
  // dari pendaftaran yang benar-benar tersimpan.
  //
  // readFormSubmission yang memegang gerbang ukuran body, asal permintaan, dan
  // pagu per-IP — ketiganya jalan sebelum body-nya ditampung.
  const submission = await readFormSubmission(request, "legal-clinic");
  if (!submission.ok) return submission.response;

  const form = submission.form;

  const response = await handleParsedForm(request, form, {
    label: "legal-clinic",
    scriptUrl: LEGAL_CLINIC_SCRIPT_URL,
    rules: RULES,
  });

  if (response.ok && !isBotSubmission(form)) {
    // Diset supaya halaman /terima-kasih bisa menolak kunjungan langsung
    // tanpa lewat form ini — lihat pemakaiannya di halaman tersebut.
    response.headers.append(
      "Set-Cookie",
      `${LEGAL_CLINIC_SUBMITTED_COOKIE}=1; Path=/hubungi/legal-clinic; Max-Age=${SUBMITTED_COOKIE_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${
        process.env.NODE_ENV === "production" ? "; Secure" : ""
      }`
    );
  }

  return response;
}
