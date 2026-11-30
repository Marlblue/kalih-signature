"use client";

import { useRouter } from "next/navigation";
import FormError from "@/components/ui/FormError";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import SelectField from "@/components/ui/SelectField";
import { UNDERLINE_INPUT, UNDERLINE_LABEL } from "@/components/ui/formStyles";
import { OTHER_OPTION } from "@/lib/forms/options";
import { thankYouPath } from "@/lib/forms/thank-you";
import { useApiForm } from "@/lib/forms/useApiForm";

const CATEGORIES = [
  "Olahraga & Kesehatan",
  "Bisnis & Profesional",
  "Kreatif & Hobi",
  "Pendidikan",
  "Sosial",
  "Otomotif",
  "Parenting & Keluarga",
  "Keagamaan",
  OTHER_OPTION,
];

const COLLAB_TYPES = [
  "Gathering / Meet Up",
  "Event / Aktivitas Komunitas",
  "Workshop / Sharing Session",
  "Venue Collaboration",
  "Food & Beverage Collaboration",
  "Sponsorship / Partnership",
  OTHER_OPTION,
];

const SUBMIT_ENDPOINT = "/api/komunitas";
const FALLBACK_ERROR = "Gagal mengirim form. Silakan coba lagi.";

export default function HubungiCommunityForm() {
  const router = useRouter();

  // Lewat route handler sendiri, bukan langsung ke Apps Script: dari server
  // status responsnya bisa dibaca, jadi pindah ke halaman terima kasih hanya kalau
  // pengajuannya memang tersimpan.
  const { status, errorMessage, isBusy, handleSubmit } = useApiForm(SUBMIT_ENDPOINT, {
    trackAs: "komunitas",
    onSuccess: () => router.push(thankYouPath("komunitas")),
    fallbackError: FALLBACK_ERROR,
  });

  return (
    <section data-reveal className="px-gutter max-w-2xl mx-auto py-16">
      <div className="bg-white p-6 sm:p-10 rounded-2xl border border-outline-variant shadow-2xl">
        <form className="space-y-8" onSubmit={handleSubmit}>
          <HoneypotField />

          <div>
            <label htmlFor="komunitas-name" className={UNDERLINE_LABEL}>
              Nama Komunitas
            </label>
            <input
              required
              id="komunitas-name"
              name="communityName"
              type="text"
              minLength={3}
              maxLength={80}
              placeholder="e.g. Tegal Running Club"
              className={UNDERLINE_INPUT}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="komunitas-social" className={UNDERLINE_LABEL}>
                Instagram / Media Sosial
              </label>
              <input
                required
                id="komunitas-social"
                name="social"
                type="text"
                minLength={3}
                maxLength={100}
                placeholder="@namakomunitas"
                className={UNDERLINE_INPUT}
              />
            </div>
            <div>
              <label htmlFor="komunitas-domicile" className={UNDERLINE_LABEL}>
                Domisili Komunitas
              </label>
              <input
                required
                id="komunitas-domicile"
                name="domicile"
                type="text"
                minLength={3}
                maxLength={60}
                placeholder="Tegal"
                className={UNDERLINE_INPUT}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="komunitas-members" className={UNDERLINE_LABEL}>
                Jumlah Anggota
              </label>
              <input
                required
                id="komunitas-members"
                name="members"
                type="number"
                inputMode="numeric"
                min={1}
                max={100000}
                placeholder="e.g. 120"
                className={UNDERLINE_INPUT}
              />
            </div>
            <SelectField
              required
              id="komunitas-category"
              name="category"
              label="Bidang / Kategori Komunitas"
              options={CATEGORIES}
              placeholder="Pilih kategori"
              otherPlaceholder="Sebutkan kategori komunitas Anda"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <NameField
              id="komunitas-pic"
              name="picName"
              label="Nama PIC"
              placeholder="Nama penanggung jawab"
            />
            <PhoneField id="komunitas-phone" label="No. WhatsApp PIC" />
          </div>

          <div>
            <label htmlFor="komunitas-activity" className={UNDERLINE_LABEL}>
              Rencana Kegiatan
            </label>
            <textarea
              required
              id="komunitas-activity"
              name="activity"
              rows={3}
              minLength={10}
              maxLength={1000}
              placeholder="Kegiatan apa yang ingin diadakan? Misalnya meet up bulanan, workshop, atau nonton bareng..."
              className={`${UNDERLINE_INPUT} resize-none`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="komunitas-participants" className={UNDERLINE_LABEL}>
                Perkiraan Jumlah Peserta
              </label>
              <input
                required
                id="komunitas-participants"
                name="participants"
                type="number"
                inputMode="numeric"
                min={1}
                max={100000}
                placeholder="e.g. 40"
                className={UNDERLINE_INPUT}
              />
            </div>
            <div>
              <label htmlFor="komunitas-date" className={UNDERLINE_LABEL}>
                Rencana Tanggal Kegiatan
              </label>
              <input
                id="komunitas-date"
                name="eventDate"
                type="date"
                className={UNDERLINE_INPUT}
              />
            </div>
          </div>

          <SelectField
            required
            id="komunitas-collab-type"
            name="collabType"
            label="Bentuk Kolaborasi yang Diharapkan"
            options={COLLAB_TYPES}
            placeholder="Pilih bentuk kolaborasi"
            otherPlaceholder="Sebutkan bentuk kolaborasi yang diharapkan"
          />

          <div>
            <label htmlFor="komunitas-concept" className={UNDERLINE_LABEL}>
              Ceritakan Konsep Kolaborasi
            </label>
            <textarea
              required
              id="komunitas-concept"
              name="concept"
              rows={4}
              minLength={10}
              maxLength={1000}
              placeholder="Jelaskan konsep kolaborasi yang Anda bayangkan bersama Kalih Signature..."
              className={`${UNDERLINE_INPUT} resize-none`}
            />
          </div>

          {status === "error" && <FormError message={errorMessage} />}

          <div className="pt-2 text-center">
            <button
              type="submit"
              disabled={isBusy}
              className="bg-primary text-on-primary px-10 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:shadow-xl active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
            >
              {isBusy ? "Mengirim..." : "Kirim Pengajuan"}
            </button>
            {/* Ditulis eksplisit supaya form ini tidak terbaca sebagai jaminan
                sponsorship atau fasilitas gratis untuk setiap komunitas. */}
            <p className="text-xs text-secondary/80 leading-relaxed max-w-sm mx-auto mt-4">
              Setiap pengajuan akan ditinjau terlebih dahulu oleh tim Kalih Signature. Pengiriman
              formulir tidak secara otomatis berarti persetujuan kolaborasi.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
