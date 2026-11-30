"use client";

import HoneypotField from "@/components/ui/HoneypotField";
import { FIELD_PADDING_ROOMY, roundedField } from "@/components/ui/formStyles";
import WhatsAppFollowUp from "@/components/ui/WhatsAppFollowUp";
import { useWhatsAppForm } from "@/lib/forms/useWhatsAppForm";

export default function ContactFormSection() {
  const { status, waUrl, popupBlocked, handleSubmit } = useWhatsAppForm(
    "kontak",
    "kontak",
    (formData) => [
      `Halo Kalih Signature! 👋`,
      ``,
      `*Nama:* ${formData.get("name")}`,
      `*No. HP:* ${formData.get("phone")}`,
      `*Subjek:* ${formData.get("subject")}`,
      ``,
      `*Pesan:*`,
      `${formData.get("message")}`,
    ]
  );

  return (
    <section data-reveal className="py-24 bg-surface">
      <div className="px-gutter max-w-container-max mx-auto">
        <div className="max-w-2xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-xl shadow-primary/5 border border-black/5">
          {status === "loading" && (
            <p className="text-center py-10 text-secondary text-sm">Menyimpan pesan Anda…</p>
          )}
          {(status === "saved" || status === "unsaved") && (
            <WhatsAppFollowUp
              saved={status === "saved"}
              waUrl={waUrl}
              popupBlocked={popupBlocked}
              savedMessage="Pesan Anda sudah kami terima."
            />
          )}
          {status === "idle" && (
            <form className="space-y-6" onSubmit={handleSubmit}>
              <HoneypotField />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="contact-name" className="sr-only">Nama Lengkap</label>
                  <input
                    required
                    id="contact-name"
                    name="name"
                    type="text"
                    minLength={3}
                    maxLength={60}
                    placeholder="Nama Lengkap"
                    className={roundedField({ background: "bg-surface", padding: FIELD_PADDING_ROOMY })}
                  />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="sr-only">Nomor Telepon</label>
                  <input
                    required
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    pattern="[0-9+][0-9+\-\s]{7,19}"
                    title="Masukkan nomor telepon yang valid, contoh: 0812xxxxxxxx"
                    placeholder="Nomor Telepon"
                    className={roundedField({ background: "bg-surface", padding: FIELD_PADDING_ROOMY })}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="sr-only">Subjek</label>
                <input
                  required
                  id="contact-subject"
                  name="subject"
                  type="text"
                  minLength={3}
                  maxLength={100}
                  placeholder="Subjek"
                  className={roundedField({ background: "bg-surface", padding: FIELD_PADDING_ROOMY })}
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="sr-only">Pesan</label>
                <textarea
                  required
                  id="contact-message"
                  name="message"
                  rows={5}
                  minLength={10}
                  maxLength={1000}
                  placeholder="Tulis pesan Anda..."
                  className={roundedField({ background: "bg-surface", padding: FIELD_PADDING_ROOMY })}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-white font-bold py-5 rounded-lg hover:shadow-xl hover:scale-[1.02] transition-all active:scale-95 shadow-lg shadow-primary/20"
              >
                Kirim Pesan
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
