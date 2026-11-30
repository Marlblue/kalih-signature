"use client";

import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  // Versi sebelumnya membuang `error` tanpa dibaca sama sekali, jadi setiap
  // kesalahan runtime di browser pengunjung hilang tanpa jejak. Minimal
  // sekarang jejaknya ada di console — `digest` adalah kode yang sama dengan
  // yang dicatat server, jadi kalau ada pengunjung melapor, kodenya bisa
  // dicocokkan dengan log aplikasi di DomaiNesia.
  useEffect(() => {
    console.error("[error boundary]", error.digest ?? "(tanpa digest)", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-gutter py-24">
      <h1 className="text-2xl font-bold text-primary mb-3">Terjadi Kesalahan</h1>
      <p className="text-secondary max-w-md mb-8">
        Maaf, terjadi kesalahan saat memuat halaman ini. Silakan coba lagi.
      </p>
      <button
        type="button"
        // retry, bukan reset: retry mengambil ulang data dari server sebelum
        // menggambar ulang, jadi error yang sifatnya sesaat (Sanity lambat,
        // proses Node baru restart) benar-benar bisa pulih dengan tombol ini.
        onClick={() => retry()}
        className="bg-primary text-white font-semibold px-8 py-3.5 rounded-full hover:shadow-xl transition-all active:scale-95"
      >
        Coba Lagi
      </button>
      {error.digest && (
        <p className="text-secondary/60 text-xs mt-6">Kode kesalahan: {error.digest}</p>
      )}
    </div>
  );
}
