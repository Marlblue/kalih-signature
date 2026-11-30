import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LegalClinicSuccess from "@/components/LegalClinicSuccess";
import { LEGAL_CLINIC_SUBMITTED_COOKIE } from "@/lib/forms/env";

export const metadata: Metadata = {
  title: "Terima Kasih | Legal Clinic Kalih Signature",
  description: "Pendaftaran Legal Clinic Anda telah kami terima.",
  // Halaman ini hanya berarti setelah submit, jadi jangan sampai muncul di
  // hasil pencarian (dan sengaja tidak didaftarkan di app/sitemap.ts).
  robots: { index: false, follow: false },
};

export default async function LegalClinicTerimaKasihPage() {
  // Halaman ini cuma boleh terlihat sesudah form terkirim — cookie-nya
  // diset oleh app/api/legal-clinic/route.ts saat submit berhasil, jadi
  // yang langsung buka URL ini (tanpa daftar) dilempar balik ke form.
  const cookieStore = await cookies();
  if (cookieStore.get(LEGAL_CLINIC_SUBMITTED_COOKIE)?.value !== "1") {
    // Catatan: karena render halamannya sudah mulai di-stream saat pemeriksaan
    // ini jalan, Next tidak bisa lagi membalas status 3xx — pengalihannya
    // dikirim sebagai <meta http-equiv="refresh"> di dalam HTML. Efeknya sama
    // (isi halaman sukses tidak ikut dirender sama sekali), hanya saja
    // pengunjung melihat halaman kosong sekejap sebelum terlempar balik.
    redirect("/hubungi/legal-clinic");
  }

  return <LegalClinicSuccess />;
}
