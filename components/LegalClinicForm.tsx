"use client";

import { useRouter } from "next/navigation";
import FormError from "@/components/ui/FormError";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import SelectField from "@/components/ui/SelectField";
import { UNDERLINE_INPUT, UNDERLINE_LABEL } from "@/components/ui/formStyles";
import { OTHER_OPTION } from "@/lib/forms/options";
import { useApiForm } from "@/lib/forms/useApiForm";

const SUCCESS_PATH = "/hubungi/legal-clinic/terima-kasih";
const SUBMIT_ENDPOINT = "/api/legal-clinic";

const CATEGORIES = [
  "Hukum Keluarga",
  "Hukum Perdata",
  "Hukum Pidana",
  "Hukum Bisnis & Perusahaan",
  "Ketenagakerjaan",
  "Pertanahan & Properti",
  OTHER_OPTION,
];

const BEFORE_REGISTERING = [
  <>Sesi berdurasi maksimal 30 menit dan bersifat sepenuhnya privat.</>,
  <>Tim kami akan menghubungi via WhatsApp untuk konfirmasi jadwal.</>,
  <>Tidak bisa diwakilkan.</>,
  <>Terdapat Commitment Fee sebesar <strong>Rp100.000</strong> yang dapat ditukar 100% untuk Food & Beverage di Kalih Signature saat acara.</>,
];

const FALLBACK_ERROR = "Gagal mengirim pendaftaran. Silakan coba lagi.";

export default function LegalClinicForm() {
  const router = useRouter();

  // Dikirim ke route handler sendiri, bukan langsung ke Apps Script: dari server
  // statusnya bisa benar-benar dibaca, jadi pendaftar hanya diarahkan ke halaman
  // terima kasih kalau datanya memang sudah tersimpan.
  //
  // `isBusy` tetap true setelah berhasil, jadi tombolnya nonaktif sepanjang jeda
  // sebelum halamannya berpindah dan form tidak bisa terkirim dua kali.
  const { status, errorMessage, isBusy, handleSubmit } = useApiForm(SUBMIT_ENDPOINT, {
    trackAs: "legal-clinic",
    fallbackError: FALLBACK_ERROR,
    onSuccess: () => router.push(SUCCESS_PATH),
  });

  return (
    <section id="daftar" data-reveal className="px-gutter max-w-container-max mx-auto py-12 sm:py-16">
      <form onSubmit={handleSubmit}>
        <HoneypotField />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-8 bg-white p-6 sm:p-10 rounded-2xl border border-outline-variant shadow-2xl shadow-primary/5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-8 pb-5 border-b border-outline-variant">
              Formulir Pendaftaran
            </h2>

            <div className="space-y-8">
              <NameField
                id="legal-name"
                name="name"
                label="Nama Lengkap *"
                placeholder="John Doe"
              />

              <PhoneField id="legal-phone" label="Nomor WhatsApp *" />

              <div>
                <label htmlFor="legal-email" className={UNDERLINE_LABEL}>
                  Email (Opsional)
                </label>
                <input
                  id="legal-email"
                  name="email"
                  type="email"
                  maxLength={80}
                  placeholder="john@example.com"
                  className={UNDERLINE_INPUT}
                />
              </div>

              <div>
                <label htmlFor="legal-domicile" className={UNDERLINE_LABEL}>
                  Domisili *
                </label>
                <input
                  required
                  id="legal-domicile"
                  name="domicile"
                  type="text"
                  minLength={3}
                  maxLength={60}
                  placeholder="Kota/Kabupaten"
                  className={UNDERLINE_INPUT}
                />
              </div>

              <SelectField
                required
                id="legal-category"
                name="category"
                label="Kategori Konsultasi *"
                options={CATEGORIES}
                placeholder="Pilih Kategori"
                otherPlaceholder="Sebutkan kategori konsultasi Anda"
              />

              <div>
                <label htmlFor="legal-message" className={UNDERLINE_LABEL}>
                  Jelaskan Permasalahan Anda *
                </label>
                <textarea
                  required
                  id="legal-message"
                  name="message"
                  rows={5}
                  maxLength={1500}
                  placeholder="Ceritakan secara singkat mengenai hal yang ingin didiskusikan..."
                  className={`${UNDERLINE_INPUT} resize-none`}
                />
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-surface p-6 sm:p-8 rounded-2xl border border-outline-variant">
              <h3 className="font-display text-xl font-bold text-primary mb-6">Sebelum Mendaftar</h3>
              <ul className="space-y-4">
                {BEFORE_REGISTERING.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary text-xl shrink-0">
                      check_circle
                    </span>
                    <p className="text-sm text-secondary leading-relaxed">{item}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-6 border-t border-outline-variant">
                <label htmlFor="legal-consent" className="flex items-start gap-3 cursor-pointer">
                  <input
                    required
                    id="legal-consent"
                    name="consent"
                    type="checkbox"
                    value="Ya"
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-outline-variant text-primary focus:ring-primary/30"
                  />
                  <span className="text-sm text-secondary leading-relaxed">
                    Saya telah membaca dan memahami informasi di atas.
                  </span>
                </label>
              </div>
            </div>

            {status === "error" && <FormError message={errorMessage} />}

            <button
              type="submit"
              disabled={isBusy}
              className="w-full bg-primary text-on-primary px-10 py-5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all hover:shadow-xl active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
            >
              {isBusy ? "Mengirim..." : "Kirim Pendaftaran"}
            </button>
          </aside>
        </div>
      </form>
    </section>
  );
}
