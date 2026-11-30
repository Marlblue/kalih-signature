import type { Metadata } from "next";
import LegalClinicHero from "@/components/LegalClinicHero";
import LegalClinicSteps from "@/components/LegalClinicSteps";
import LegalClinicForm from "@/components/LegalClinicForm";

export const metadata: Metadata = {
  // Tanpa nama narasumber, mengikuti posternya: yang bersangkutan tidak
  // bersedia ditampilkan. Judul lamanya menyebut nama lengkap plus gelar, dan
  // judul ini yang tampil di hasil pencarian, bukan cuma di tab.
  title: "Legal Clinic | Kalih Signature",
  alternates: { canonical: "/hubungi/legal-clinic" },
  description:
    "Gratis konsultasi permasalahan hukum secara privat selama 30 menit di Kalih Signature Tegal, bersama pakar dan praktisi hukum berpengalaman lebih dari 30 tahun. Kuota terbatas, daftar sekarang.",
};

// Programnya sudah beberapa kali dicabut lalu ditayangkan lagi atas permintaan
// klien. Yang berubah saat dicabut cuma empat tempat: metadata `robots` di
// berkas ini, entri rutenya di app/sitemap.ts, <LegalClinicTeaser /> di
// app/(site)/page.tsx, dan kartunya di components/HubungiQuickActions.tsx.
// Komponen di components/ jangan ikut dihapus.
export default function LegalClinicPage() {
  return (
    <>
      <LegalClinicHero />
      <LegalClinicSteps />
      <LegalClinicForm />
    </>
  );
}
