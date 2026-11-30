import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import ThankYouScreen from "@/components/ui/ThankYouScreen";
import { THANK_YOU_CONTENT, THANK_YOU_COOKIE, isThankYouForm } from "@/lib/forms/thank-you";

type Props = { params: Promise<{ form: string }> };

export const metadata: Metadata = {
  title: "Terima Kasih | Kalih Signature",
  description: "Isian Anda sudah kami terima.",
  // Halaman ini hanya berarti setelah submit, jadi jangan sampai muncul di
  // hasil pencarian (dan sengaja tidak didaftarkan di app/sitemap.ts).
  robots: { index: false, follow: false },
};

/**
 * Hanya bisa dilihat sesudah form-nya benar-benar tersimpan: cookie penandanya
 * dipasang handleParsedForm di lib/forms/handler.ts, dan yang datang tanpa
 * cookie itu dilempar balik ke form-nya.
 *
 * Konsekuensinya halaman ini dirender per permintaan, bukan dibuat sekali saat
 * build, karena isinya bergantung pada cookie pengunjung. Versi pertama halaman
 * ini statis dan bisa dibuka siapa saja lewat URL-nya.
 */
export default async function TerimaKasihPage({ params }: Props) {
  const { form } = await params;
  if (!isThankYouForm(form)) notFound();

  const { formHref, message, action } = THANK_YOU_CONTENT[form];

  const cookieStore = await cookies();
  if (cookieStore.get(THANK_YOU_COOKIE)?.value !== "1") {
    // Sama seperti halaman terima kasih Legal Clinic: render-nya sudah mulai
    // di-stream saat pemeriksaan ini jalan, jadi pengalihannya dikirim sebagai
    // <meta http-equiv="refresh">, bukan status 3xx. Isi halaman terima kasihnya
    // tetap tidak ikut terkirim.
    redirect(formHref);
  }

  return (
    <ThankYouScreen action={action}>
      <p className="text-secondary text-base sm:text-lg leading-relaxed">{message}</p>
    </ThankYouScreen>
  );
}
