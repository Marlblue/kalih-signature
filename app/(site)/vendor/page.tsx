import type { Metadata } from "next";
import VendorHero from "@/components/VendorHero";
import VendorForm from "@/components/VendorForm";

export const metadata: Metadata = {
  title: "Jadi Vendor Partner | Kalih Signature",
  alternates: { canonical: "/vendor" },
  description:
    "Kalih Signature Tegal membuka kolaborasi dengan vendor catering, wedding dan lamaran planner, dekorasi, serta layanan event lainnya. Daftarkan usaha Anda lewat formulir ini.",
};

// Sengaja tidak ditautkan dari /hubungi maupun navbar: halamannya dipakai
// sebagai tujuan kampanye vendor di media sosial, bukan sebagai jalur kontak
// untuk tamu. Tetap didaftarkan di app/sitemap.ts supaya bisa ditemukan mesin
// pencari.
export default function VendorPage() {
  return (
    <>
      <VendorHero />
      <VendorForm />
    </>
  );
}
