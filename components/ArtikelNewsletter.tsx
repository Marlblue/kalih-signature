"use client";

import { useRouter } from "next/navigation";
import HoneypotField from "@/components/ui/HoneypotField";
import { thankYouPath } from "@/lib/forms/thank-you";
import { useApiForm } from "@/lib/forms/useApiForm";

const SUBMIT_ENDPOINT = "/api/pesan";

/**
 * Sebelumnya submit-nya cuma mengganti tampilan jadi "Terima kasih sudah
 * berlangganan!" tanpa mengirim email pengunjung ke mana pun. Sekarang
 * alamatnya benar-benar masuk tab "Newsletter" di Sheet lewat /api/pesan, dan
 * konfirmasinya hanya muncul kalau penyimpanannya memang berhasil.
 */
export default function ArtikelNewsletter() {
  const router = useRouter();
  const { status, errorMessage, isBusy, handleSubmit } = useApiForm(SUBMIT_ENDPOINT, {
    trackAs: "newsletter",
    prepare: (formData) => formData.set("formType", "newsletter"),
    onSuccess: () => router.push(thankYouPath("newsletter")),
  });

  return (
    <section data-reveal className="mt-24 px-gutter max-w-container-max mx-auto">
      <div className="p-8 md:p-12 bg-surface rounded-2xl flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="max-w-md text-center md:text-left">
          <h3 className="font-display text-2xl font-bold text-primary mb-2">Tetap Terhubung</h3>
          <p className="text-secondary">
            Dapatkan update mingguan tentang event eksklusif dan menu spesial langsung ke inbox
            Anda.
          </p>
        </div>
        <form
          onSubmit={handleSubmit}
          className="w-full md:w-auto flex flex-col gap-3"
          aria-describedby={status === "error" ? "newsletter-error" : undefined}
        >
          <HoneypotField />
          <div className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="newsletter-email" className="sr-only">
              Email Anda
            </label>
            <input
              required
              id="newsletter-email"
              type="email"
              name="email"
              maxLength={120}
              placeholder="Email Anda"
              className="bg-white border border-black/10 rounded-full px-6 py-3 min-w-[260px] focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all outline-none"
            />
            <button
              type="submit"
              disabled={isBusy}
              className="bg-primary text-white px-8 py-3 rounded-full font-bold hover:shadow-lg transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {isBusy ? "Mengirim..." : "Subscribe"}
            </button>
          </div>
          {status === "error" && (
            <p id="newsletter-error" role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
