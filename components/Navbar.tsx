"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS, WHATSAPP_RESERVATION_URL } from "@/lib/constants";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsMenuOpen(false);
  }

  // HTML dari server selalu menggambar navbar versi "belum di-scroll", karena
  // server tidak tahu posisi scroll. Saat halaman di-refresh di tengah, browser
  // mengembalikan posisi scroll lebih dulu, lalu begitu JavaScript jalan navbar
  // baru menyadarinya. Dengan transisi yang sudah menyala dari awal, koreksi itu
  // ikut dianimasikan: diukur di produksi, navbar desktop menyusut 96 -> 64px
  // dan logonya ikut mengecil selama sekitar 450 ms tepat setelah halaman
  // tampil, dan pengunjung melihatnya sebagai navbar yang bergeser sendiri.
  //
  // Karena itu koreksi pertama dijalankan tanpa transisi. useLayoutEffect,
  // bukan useEffect, supaya ukuran yang benar sudah terpasang sebelum frame
  // berikutnya digambar. Transisinya baru dinyalakan dua frame kemudian: satu
  // frame saja tidak cukup, karena kalau perubahan ukuran dan nyalanya transisi
  // jatuh di hitungan gaya yang sama, browser tetap menganimasikannya dari
  // ukuran lama.
  useLayoutEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setCanAnimate(true));
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  // Menu yang terbuka menutupi seluruh layar, jadi Escape harus bisa menutupnya
  // — pengguna keyboard tidak punya cara lain selain menyusuri seluruh isinya
  // dulu untuk sampai ke tombol tutup.
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMenuOpen]);

  // Tinggi navbar dan logo sengaja tetap yang dianimasikan, walau globals.css
  // meminta gerakan cukup lewat opacity dan transform. Versi transform berarti
  // logonya menyusut dengan scale sementara kotak tata letaknya tetap setinggi
  // versi besar, lalu menonjol keluar dari navbar yang sudah mengecil. Navbar
  // ini fixed, jadi animasi tingginya tidak menggeser isi halaman, dan hanya
  // jalan saat melewati batas 50px.
  //
  // Yang dibatasi adalah propertinya: transition-all sebelumnya ikut
  // menganimasikan perubahan apa pun, termasuk yang tidak dimaksudkan seperti
  // pergantian ukuran di breakpoint saat layar diputar. Kurvanya --ease-settle
  // supaya sama dengan gerakan lain di situs.
  //
  // Di layar pendek (varian short, lihat globals.css) navbar langsung memakai
  // ukuran versi sudah di-scroll. Nav 96px dengan logo 88px memakan seperempat
  // tinggi HP landscape, dan di laptop 1366x657 membuat judul hero menempel di
  // bawahnya. Akibatnya di layar itu navbar tidak menyusut lagi saat di-scroll,
  // karena memang sudah di ukuran terkecilnya.
  return (
    <nav
      className={`fixed top-0 w-full z-50 bg-primary sm:bg-primary/95 sm:backdrop-blur-xl border-b border-white/10 ${canAnimate ? "transition-[height,box-shadow] duration-500 ease-(--ease-settle)" : ""} ${isScrolled ? "h-14 sm:h-16 shadow-lg shadow-black/10" : "h-16 sm:h-24 short:h-16"
        }`}
    >
      <div className="flex justify-between items-center w-full px-gutter max-w-container-max mx-auto h-full">
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/logos-navbar/kalih-wordmark-v4.webp"
            alt="Kalih Signature"
            // Rasio berkasnya 1667:943. Tinggi tampilnya diatur kelas di bawah,
            // tapi pasangan angka ini yang dipakai browser untuk memesan ruang
            // sebelum gambarnya datang: rasio yang meleset menggeser menu di
            // sebelahnya begitu logonya selesai dimuat.
            width={176}
            height={100}
            // Sengaja tidak lewat /_next/image. Optimizer memilih format dari
            // header Accept: klien yang tidak menyebut image/webp (crawler,
            // pemindai) diberi JPEG, dan JPEG tidak punya alpha, jadi latar
            // transparannya jadi hitam. Proxy DomaiNesia menyimpan respons itu
            // berdasarkan URL saja tanpa Vary, lalu menyajikan JPEG yang sama ke
            // semua pengunjung. Itu yang membuat logo v3 tampil hitam di w=384
            // dan w=640 sehari setelah dideploy. Berkasnya sudah diperkecil ke
            // 480px (cukup untuk tinggi tampil terbesar di layar DPR 3) supaya
            // tidak perlu optimizer. Footer dan /hubungi memakai aturan yang sama.
            unoptimized
            priority
            className={`w-auto ${canAnimate ? "transition-[height] duration-500 ease-(--ease-settle)" : ""} ${isScrolled ? "h-9 sm:h-12 md:h-14" : "h-10 sm:h-16 md:h-22 short:sm:h-12 short:md:h-14"
              }`}
          />
        </Link>
        <div className="hidden lg:flex items-center gap-10">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${isActive ? "text-white" : "text-white/80 hover:text-white"
                  }`}
              >
                {link.label}
              </Link>
            );
          })}
          <a
            href={WHATSAPP_RESERVATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-primary text-sm font-semibold px-8 py-3 rounded-full hover:shadow-xl hover:shadow-black/10 transition-all active:scale-95"
          >
            Reservasi Sekarang
          </a>
        </div>
        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="menu-utama"
          aria-label={isMenuOpen ? "Tutup menu" : "Buka menu"}
          className="lg:hidden flex items-center justify-center w-11 h-11 -mr-2 text-white"
        >
          <span className="material-symbols-outlined text-3xl">
            {isMenuOpen ? "close" : "menu"}
          </span>
        </button>
      </div>

      {/* inert saat tertutup: panelnya hanya diciutkan dengan max-h-0, jadi
          tanpa ini seluruh tautan di dalamnya tetap bisa dijangkau Tab dan
          dibacakan screen reader padahal tidak terlihat di layar. */}
      <div
        id="menu-utama"
        inert={!isMenuOpen}
        className={`lg:hidden absolute top-full left-0 w-full bg-primary/98 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/20 overflow-hidden transition-[max-height,opacity] duration-300 ease-(--ease-settle) ${isMenuOpen ? "max-h-[calc(100vh-4rem)] opacity-100" : "max-h-0 opacity-0"
          }`}
      >
        <div className="px-gutter py-6 flex flex-col gap-1 max-w-container-max mx-auto">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-base font-medium py-3 border-b border-white/10 transition-colors ${isActive ? "text-white" : "text-white/80 hover:text-white"
                  }`}
              >
                {link.label}
              </Link>
            );
          })}
          <a
            href={WHATSAPP_RESERVATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-primary text-sm font-semibold px-8 py-3.5 rounded-full text-center hover:shadow-xl hover:shadow-black/10 transition-all active:scale-95 mt-5"
          >
            Reservasi Sekarang
          </a>
        </div>
      </div>
    </nav>
  );
}
