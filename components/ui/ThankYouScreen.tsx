import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Tautan lanjutan opsional di samping tombol kembali, mis. ke WhatsApp. */
  action?: { href: string; label: string };
};

/**
 * Isi halaman terima kasih, dipakai /terima-kasih/[form] dan halaman terima
 * kasih Legal Clinic. Tampilannya diambil dari halaman Legal Clinic yang lebih
 * dulu ada, supaya pengunjung yang mengisi dua form berbeda tidak melihat dua
 * gaya "berhasil" yang tidak saling kenal.
 *
 * Isinya diterima sebagai children, bukan satu string pesan: Legal Clinic butuh
 * dua paragraf dengan penekanan berbeda.
 */
export default function ThankYouScreen({ children, action }: Props) {
  return (
    <section className="px-gutter max-w-container-max mx-auto pt-32 sm:pt-40 pb-16 sm:pb-24">
      {/* Pola masuknya sama dengan hero halaman depan (aturannya di komentar
          .hero-settle di globals.css): ikon dan judul terlihat sejak frame
          pertama, pesan dan tombolnya memudar menyusul. */}
      <div className="max-w-2xl mx-auto text-center">
        <div className="hero-settle w-20 h-20 mx-auto mb-8 rounded-full bg-primary/10 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary text-4xl fill-1">
            check_circle
          </span>
        </div>
        <h1 className="hero-settle font-display text-3xl sm:text-4xl md:text-5xl font-bold text-primary mb-6 tracking-tight">
          Terima Kasih
        </h1>
        <div className="hero-enter mb-10" style={{ animationDelay: "120ms" }}>
          {children}
        </div>
        <div
          className="hero-enter flex flex-col sm:flex-row items-center justify-center gap-4"
          style={{ animationDelay: "240ms" }}
        >
          <Link
            href="/"
            className="inline-block bg-primary text-on-primary px-10 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:shadow-xl active:scale-95"
          >
            Kembali ke Beranda
          </Link>
          {action && (
            <a
              href={action.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-primary text-primary px-10 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:bg-primary/5 active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              {action.label}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
