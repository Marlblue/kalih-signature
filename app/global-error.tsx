"use client";

import { useEffect } from "react";
import { WHATSAPP_NUMBER_DISPLAY, WHATSAPP_RESERVATION_URL } from "@/lib/constants";
import "./globals.css";

/**
 * Cadangan terakhir kalau layout akar sendiri yang gagal. app/(site)/error.tsx
 * tidak bisa menangkap itu karena ia berada di dalam layout yang rusak.
 *
 * File ini menggantikan seluruh dokumen, jadi `<html>`/`<body>` dan stylesheet
 * dipasang sendiri. Font next/font sengaja tidak dimuat: kalau yang rusak justru
 * bagian layout akar, makin sedikit yang dibawa ke sini makin besar peluang
 * halaman ini sendiri tetap tampil.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[global error]", error.digest ?? "(tanpa digest)", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col items-center justify-center text-center px-6">
        <title>Terjadi Kesalahan | Kalih Signature</title>
        <h1 className="text-2xl font-bold text-primary mb-3">Terjadi Kesalahan</h1>
        <p className="text-secondary max-w-md mb-8">
          Situs sedang bermasalah. Silakan coba lagi sebentar, atau hubungi kami lewat WhatsApp.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="bg-primary text-white font-semibold px-8 py-3.5 rounded-full"
          >
            Coba Lagi
          </button>
          <a
            href={WHATSAPP_RESERVATION_URL}
            className="border border-primary text-primary font-semibold px-8 py-3.5 rounded-full"
          >
            WhatsApp {WHATSAPP_NUMBER_DISPLAY}
          </a>
        </div>
        {error.digest && (
          <p className="text-secondary/60 text-xs mt-6">Kode kesalahan: {error.digest}</p>
        )}
      </body>
    </html>
  );
}
