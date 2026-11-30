"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import FormError from "@/components/ui/FormError";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import SelectField from "@/components/ui/SelectField";
import {
  PREFIXED_FIELD_INPUT,
  PREFIXED_FIELD_LABEL,
  PREFIXED_FIELD_WRAPPER,
  UNDERLINE_INPUT,
  UNDERLINE_LABEL,
} from "@/components/ui/formStyles";
import { OTHER_OPTION } from "@/lib/forms/options";
import { thankYouPath } from "@/lib/forms/thank-you";
import { useApiForm } from "@/lib/forms/useApiForm";

// Opsi terakhir memakai OTHER_OPTION, bukan "Other" seperti sebelumnya: form
// ini satu-satunya yang menampilkan opsinya dalam bahasa Inggris, dan yang
// membacanya pengunjung.
const PLATFORMS = ["Instagram", "TikTok", "YouTube", "X / Twitter", OTHER_OPTION];

const SUBMIT_ENDPOINT = "/api/kolaborasi";
const FALLBACK_ERROR = "Gagal mengirim form. Silakan coba lagi.";

export default function HubungiCollaborationForm() {
  const [username, setUsername] = useState("");

  const router = useRouter();

  // Lewat route handler sendiri, bukan langsung ke Apps Script: dari server
  // status responsnya bisa dibaca, jadi pindah ke halaman terima kasih hanya kalau
  // pengajuannya memang tersimpan.
  const { status, errorMessage, isBusy, handleSubmit } = useApiForm(SUBMIT_ENDPOINT, {
    trackAs: "kolaborasi-kol",
    onSuccess: () => router.push(thankYouPath("kolaborasi-kol")),
    fallbackError: FALLBACK_ERROR,
    prepare: (formData) => {
      formData.set("username", `@${username}`);
    },
  });

  return (
    <section data-reveal className="px-gutter max-w-2xl mx-auto py-16">
      <div className="bg-white p-6 sm:p-10 rounded-2xl border border-outline-variant shadow-2xl">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-2">
            Kolaborasi KOL x Kalih Signature
          </h2>
          <p className="text-secondary text-sm max-w-md mx-auto">
            Lengkapi proposal di bawah ini dan tim kami akan meninjau pengajuan Anda dalam waktu 48 jam.
          </p>
        </div>

        <form className="space-y-8" onSubmit={handleSubmit}>
          <HoneypotField />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <NameField
              id="hubungi-collab-name"
              name="name"
              label="Nama Lengkap"
              placeholder="Your full name"
            />
            <PhoneField id="hubungi-collab-phone" label="No. Telp / WhatsApp" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <SelectField
              required
              id="hubungi-collab-platform"
              name="platform"
              label="Platform Utama"
              options={PLATFORMS}
              placeholder="Pilih platform"
              otherPlaceholder="Sebutkan platform lainnya"
              // Sama dengan aturan `platform` di app/api/kolaborasi/route.ts.
              // Nama platform yang pendek ("X") harus tetap bisa diketik, jadi
              // batas bawahnya dua, bukan tiga seperti isian "Lainnya" lain.
              otherMinLength={2}
              otherMaxLength={40}
            />
            <div>
              <label htmlFor="hubungi-collab-username" className={UNDERLINE_LABEL}>
                Username
              </label>
              <div className={PREFIXED_FIELD_WRAPPER}>
                <span className={PREFIXED_FIELD_LABEL}>@</span>
                {/* Tanpa `name`: prepare di useApiForm yang menempelkan "@" di
                    depannya sebelum dikirim, jadi kalau input ini ikut bernama
                    "username" nilainya terkirim dua kali tanpa prefiks. */}
                <input
                  required
                  id="hubungi-collab-username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value.replace(/^@+/, ""))}
                  pattern="[A-Za-z0-9._]{2,30}"
                  title="Masukkan username yang valid, contoh: yourhandle"
                  placeholder="yourhandle"
                  className={PREFIXED_FIELD_INPUT}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="hubungi-collab-followers" className={UNDERLINE_LABEL}>
                Jumlah Follower
              </label>
              {/* Satuannya ditulis dua bentuk huruf, bukan (k|rb|jt|m): atribut
                  pattern tidak mengenal flag case-insensitive, jadi pola versi
                  huruf kecil menahan "50K" di browser padahal aturan server
                  (app/api/kolaborasi/route.ts) memakai /i dan menerimanya. */}
              <input
                required
                id="hubungi-collab-followers"
                name="followers"
                type="text"
                // Sama dengan aturan `followers` di app/api/kolaborasi/route.ts.
                // Pola di bawah tidak membatasi panjangnya, jadi tanpa baris ini
                // angka yang kepanjangan lolos di browser lalu ditolak server
                // dengan pesan yang tidak menyebut isian mana yang salah.
                maxLength={20}
                pattern="[0-9]+([.,][0-9]+)?\s?([kK]|[rR][bB]|[jJ][tT]|[mM])?"
                title="Masukkan jumlah follower yang valid, contoh: 50k atau 1.2jt"
                placeholder="e.g. 50k"
                className={UNDERLINE_INPUT}
              />
            </div>
            <div>
              <label htmlFor="hubungi-collab-domicile" className={UNDERLINE_LABEL}>
                Domisili
              </label>
              <input
                required
                id="hubungi-collab-domicile"
                name="domicile"
                type="text"
                minLength={3}
                maxLength={60}
                placeholder="Tegal"
                className={UNDERLINE_INPUT}
              />
            </div>
          </div>

          <div>
            <label htmlFor="hubungi-collab-message" className={UNDERLINE_LABEL}>
              Pesan / Proposal
            </label>
            <textarea
              required
              id="hubungi-collab-message"
              name="message"
              rows={4}
              minLength={10}
              maxLength={1000}
              placeholder="Briefly describe your vision for this collaboration..."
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
          </div>
        </form>
      </div>
    </section>
  );
}
