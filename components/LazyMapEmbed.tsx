"use client";

import { useEffect, useRef, useState } from "react";

interface LazyMapEmbedProps {
  src: string;
  title: string;
  className?: string;
  allowFullScreen?: boolean;
}

/**
 * Memasang iframe Google Maps hanya setelah wadahnya masuk viewport.
 * `loading="lazy"` bawaan browser saja masih terpicu terlalu awal di simulasi
 * ponsel PSI yang jaringannya dicekik — Chrome melebarkan jarak lazy-load-nya
 * di koneksi lambat — sehingga ~300-400 KiB JavaScript Maps ikut terunduh
 * tepat di jendela waktu yang menentukan LCP.
 */
export default function LazyMapEmbed({
  src,
  title,
  className,
  allowFullScreen,
}: LazyMapEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full">
      {shouldLoad && (
        <iframe
          src={src}
          className={className}
          allowFullScreen={allowFullScreen}
          referrerPolicy="no-referrer-when-downgrade"
          // Yang penting di sini justru apa yang TIDAK ada di daftarnya:
          // allow-top-navigation. Tanpa sandbox, isi iframe berhak memindahkan
          // seluruh tab ke alamat lain, dan pengunjung melihatnya seolah situs
          // ini yang mengarahkannya. Empat izin yang diberikan adalah yang
          // memang dibutuhkan peta Google: skripnya, origin google.com-nya
          // sendiri (iframe ini lintas-origin, jadi allow-same-origin tidak
          // membocorkan apa pun milik situs ini), dan membuka Maps di tab baru
          // saat pengunjung menekan "Lihat peta lebih besar".
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          title={title}
        />
      )}
    </div>
  );
}
