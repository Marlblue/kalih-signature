import Image from "next/image";
import Link from "next/link";
import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";

export default function HubungiQuickActions() {
  return (
    <section className="px-gutter max-w-xl mx-auto space-y-4 mb-8">
      <a
        href={WHATSAPP_RESERVATION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="rise-in shimmer-button flex items-center justify-between w-full bg-primary text-on-primary p-5 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined">chat</span>
          <span className="text-xs font-bold uppercase tracking-widest">Reservasi via WhatsApp</span>
        </div>
        <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
      </a>
      <Link
        href="/hubungi/kolaborasi"
        style={{ animationDelay: "120ms" }}
        className="rise-in group flex items-center justify-between w-full bg-surface text-primary p-5 rounded-xl border border-outline-variant transition-all hover:bg-primary/5 hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined">handshake</span>
          <span className="text-xs font-bold uppercase tracking-widest">Form Kolaborasi KOL</span>
        </div>
        <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1">
          arrow_forward_ios
        </span>
      </Link>
      <Link
        href="/hubungi/komunitas"
        style={{ animationDelay: "240ms" }}
        className="rise-in group flex items-center justify-between w-full bg-surface text-primary p-5 rounded-xl border border-outline-variant transition-all hover:bg-primary/5 hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined">groups</span>
          <span className="text-xs font-bold uppercase tracking-widest">
            Ruang Kolaborasi Komunitas
          </span>
        </div>
        <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1">
          arrow_forward_ios
        </span>
      </Link>
      <Link
        href="/hubungi/legal-clinic"
        style={{ animationDelay: "360ms" }}
        className="rise-in group flex items-center justify-between gap-4 w-full bg-surface text-primary p-5 rounded-xl border border-outline-variant transition-all hover:bg-primary/5 hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99]"
      >
        <div className="flex items-center gap-4 min-w-0">
          {/* Poster, bukan ikon seperti tiga tautan di atas: pengunjung yang
              datang dari teaser beranda mengenali kartu ini lebih dulu dari
              gambarnya. Perannya tetap dekoratif, karena lebar asli posternya
              1080px dan di 48px teks di dalamnya tidak terbaca sama sekali.
              Yang menyampaikan isinya tetap teks di sebelahnya. */}
          <div className="relative aspect-[108/125] w-12 shrink-0 rounded-md overflow-hidden">
            <Image
              src="/legal-clinic/legal-clinic-poster-v2.webp"
              alt="Poster Legal Clinic Kalih Signature: gratis konsultasi permasalahan hukum bersama pakar dan praktisi hukum berpengalaman lebih dari 30 tahun."
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>
          <span className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-widest">Legal Clinic (Kolaborasi With Kalih Signature)</span>
            {/* Satu-satunya baris di sini yang perlu keterangan tambahan: judul
                tiga tautan di atas sudah menjelaskan dirinya sendiri, sedangkan
                "Legal Clinic" saja tidak memberi tahu acaranya gratis, privat,
                dan berkuota. */}
            <span className="block text-xs sm:text-sm text-secondary leading-snug mt-1">
              Gratis konsultasi hukum privat 30 menit, kuota terbatas.
            </span>
          </span>
        </div>
        <span className="material-symbols-outlined text-sm shrink-0 transition-transform group-hover:translate-x-1">
          arrow_forward_ios
        </span>
      </Link>
    </section>
  );
}
