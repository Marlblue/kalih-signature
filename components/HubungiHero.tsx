import Image from "next/image";
import { BUSINESS_HOURS } from "@/lib/constants";

export default function HubungiHero() {
  return (
    // Pola masuknya sama dengan hero halaman depan (aturannya di komentar
    // .hero-settle di globals.css). Lingkaran logo ikut .hero-settle, bukan
    // .hero-enter: gambar di dalamnya priority dan termasuk kandidat LCP di
    // layar ponsel, jadi tidak boleh mulai dari opacity 0.
    <header className="pt-24 sm:pt-32 pb-8 px-gutter flex flex-col items-center text-center max-w-2xl mx-auto">
      <div className="hero-settle w-24 h-24 sm:w-28 sm:h-28 bg-primary rounded-full flex items-center justify-center mb-6">
        <Image
          src="/logos-navbar/kalih-wordmark-v4.webp"
          alt="Kalih Signature"
          width={300}
          height={170}
          // Alasannya di komentar logo Navbar: lewat optimizer, logo ini bisa
          // tersaji sebagai JPEG berlatar hitam.
          unoptimized
          priority
          className="h-9 sm:h-11 w-auto"
        />
      </div>
      <h1 className="hero-settle font-display text-3xl sm:text-4xl font-bold text-primary mb-3 tracking-tight">
        Kalih Signature
      </h1>
      <p className="hero-enter text-secondary max-w-xs sm:max-w-md" style={{ animationDelay: "120ms" }}>
        Tempat nyaman untuk ngopi, makan, kerja, meeting, dan merayakan momen spesial di Tegal.
      </p>
      <div
        className="hero-enter mt-4 flex items-center gap-2 px-4 py-1.5 bg-surface border border-outline-variant rounded-full"
        style={{ animationDelay: "240ms" }}
      >
        <span className="material-symbols-outlined text-primary text-sm">schedule</span>
        <span className="text-xs font-bold text-primary uppercase tracking-widest">{BUSINESS_HOURS}</span>
      </div>
    </header>
  );
}
