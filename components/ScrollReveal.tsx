"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(2rem)" },
  { opacity: 1, transform: "translateY(0)" },
];

const TIMING: KeyframeAnimationOptions = {
  duration: 900,
  // Nilai --ease-settle di globals.css, disalin karena easing di sini harus
  // berupa string jadi. Dengan kurva yang sama seperti kepala halaman, section
  // yang muncul saat digulir terasa melanjutkan gerakan hero, bukan animasi
  // lain yang kebetulan berurutan. Versi sebelumnya ease-out 1000ms dengan
  // jarak 2.5rem: dibandingkan hero yang sudah mengendap, section-section itu
  // terasa melayang lama sebelum berhenti.
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  // forwards: elemennya berhenti di keadaan akhir animasi, jadi opacity: 0
  // dari globals.css tidak berlaku lagi setelah animasinya selesai.
  fill: "forwards",
};

/** Bertahan lintas render dan lintas perpindahan halaman, jadi section yang
 *  sudah pernah muncul tidak diamati (atau dianimasikan) dua kali. */
const revealed = new WeakSet<Element>();

/**
 * Memunculkan setiap elemen bertanda data-reveal begitu masuk viewport.
 * Dipasang sekali dari root layout, yang tetap hidup saat pindah halaman lewat
 * next/link — karena itu efeknya dijalankan ulang tiap pathname berubah supaya
 * section di halaman baru ikut diamati.
 *
 * Section yang datanya dari Sanity bisa masuk DOM setelah querySelectorAll di
 * bawah selesai berjalan. MutationObserver menangkap yang telat itu supaya
 * tidak tertinggal pada opacity: 0 sampai halaman di-reload.
 *
 * Animasinya dijalankan lewat Web Animations API, bukan dengan menempelkan
 * kelas atau atribut ke elemennya. Dua versi sebelumnya (kelas `is-visible`,
 * lalu atribut `data-revealed`) sama-sama melaporkan hydration mismatch:
 * sebagian section di homepage di-import lewat next/dynamic sehingga
 * hidrasinya selesai belakangan, sementara komponen ini sudah terpasang dari
 * root layout dan keburu mengubah DOM-nya — React lalu menemukan markup yang
 * berbeda dari kiriman server. Mengganti kelas dengan atribut tidak menolong;
 * React membandingkan atribut tambahan juga.
 *
 * element.animate() tidak menyentuh satu pun atribut: tidak ada className,
 * data-*, maupun style yang berubah, jadi tidak ada yang bisa dibandingkan
 * React saat hidrasi — sekaligus menutup bug lanjutannya, yaitu penanda yang
 * hilang saat React me-render ulang elemen itu dan membuat section-nya
 * kembali transparan.
 */
export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    // Pengunjung yang memasang "kurangi gerak" tidak dianimasikan sama sekali;
    // globals.css sudah menampilkan section-section itu apa adanya.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          revealed.add(entry.target);
          entry.target.animate(KEYFRAMES, TIMING);
        }
      },
      { threshold: 0, rootMargin: "0px 0px 300px 0px" }
    );

    // reveal-fallback di globals.css memunculkan section sendiri setelah
    // beberapa detik, untuk berjaga kalau komponen ini tidak pernah jalan.
    // Membatalkannya lewat getAnimations() tidak menyentuh atribut apa pun,
    // jadi tetap aman terhadap hydration mismatch yang dijelaskan di atas.
    const observe = (target: HTMLElement) => {
      if (revealed.has(target)) return;
      const fallback = target
        .getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName === "reveal-fallback");
      if (fallback?.playState === "finished") {
        // Sudah terlanjur tampil karena hidrasinya lambat: dibiarkan.
        revealed.add(target);
        return;
      }
      fallback?.cancel();
      observer.observe(target);
    };

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach(observe);

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.matches("[data-reveal]")) observe(node);
          node.querySelectorAll<HTMLElement>("[data-reveal]").forEach(observe);
        }
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return null;
}
