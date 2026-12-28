"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";

type Poster = { src: string; alt: string; label: string };

/**
 * Halaman buku menu cetak dari klien (Desember 2026, 13 halaman), dirender 1600px dari PDF-nya.
 * Sampulnya tidak dipasang karena tidak memuat menu. Bulan ada di nama berkas supaya edisi
 * berikutnya otomatis memakai nama baru: gambar di /public di-cache setahun.
 */
const SECTIONS: { id: string; eyebrow: string; title: string; posters: Poster[] }[] = [
  {
    id: "minuman",
    eyebrow: "Yang Pertama Dicari",
    title: "Minuman",
    posters: [
      {
        src: "/menu-kalih/menu-kalih-2026-12-espresso-manual-brew-tea.webp",
        alt: "Menu Espresso Based, Manual Brew, dan Artisan Tea Kalih Signature",
        label: "Espresso, Manual Brew & Artisan Tea",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-coffee-milk.webp",
        alt: "Menu kopi susu: Kalih Signature, Palm Sugar, Salted Caramel, Butterscotch, dan Kalih Pokat Kalih Signature",
        label: "Coffee Milk",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-americano-tea.webp",
        alt: "Menu Americano buah dan teh: Berrycano, Americano Peach, Thai Tea, dan Lychee Tea Kalih Signature",
        label: "Fruity Americano & Tea",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-mocktail.webp",
        alt: "Menu mocktail: Nanas Berawan, Espresso Dynamite, Lychee O'reilly, dan Summer Cloud Kalih Signature",
        label: "Mocktail",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-creamy-milky.webp",
        alt: "Menu minuman susu: Choco Mint Latte, Greentea Cookies, Taro, dan Red Velvet Kalih Signature",
        label: "Creamy Milky",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-smoothies-matcha.webp",
        alt: "Menu smoothies dan matcha: Dragon Boost, Happy Avocado, Matcha Praline, dan Matcha Latte Kalih Signature",
        label: "Smoothies & Matcha",
      },
    ],
  },
  {
    id: "utama",
    eyebrow: "Waktunya Makan Enak",
    title: "Menu Utama",
    posters: [
      {
        src: "/menu-kalih/menu-kalih-2026-12-rice-dishes.webp",
        alt: "Menu nasi: Nasi Goreng Spesial, Ayam Goreng, Bebek Goreng, dan Mandhi Sulthan Kalih Signature",
        label: "Rice & Dishes",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-bento-bowl.webp",
        alt: "Menu Bento dan Rice Bowl: Chicken Mushroom Japanese, Balinese Sambal, dan Dori Bento Kalih Signature",
        label: "Bento & Bowl",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-mie-kuah.webp",
        alt: "Menu mie dan kuah: Katana Spicy, Mie Goreng, Tom Yum, dan Tongseng Kalih Signature",
        label: "Mie & Kuah",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-western.webp",
        alt: "Menu western: Creamy Carbonara, Aglio Olio, Texas Chicken Steak, dan Chicken Steak BBQ Kalih Signature",
        label: "Western Style",
      },
    ],
  },
  {
    id: "snack",
    eyebrow: "Teman Cerita Panjang",
    title: "Snack & Dessert",
    posters: [
      {
        src: "/menu-kalih/menu-kalih-2026-12-savory-bites.webp",
        alt: "Menu camilan gurih: French Fries, Potato Wedges, Spicy Chicken Wing, dan Mix Platter Royal Kalih Signature",
        label: "Savory Bites",
      },
      {
        src: "/menu-kalih/menu-kalih-2026-12-toast-bites.webp",
        alt: "Menu roti panggang dan camilan manis: Churros, Banana Pop, dan Chocotella Toast Kalih Signature",
        label: "Toast & Bites",
      },
    ],
  },
];

export default function MenuPosterGallery() {
  const [active, setActive] = useState<Poster | null>(null);

  // Poster yang terbuka menutupi seluruh layar. Tanpa Escape, pengguna keyboard
  // hanya punya tombol tutup di pojok atas; dan tanpa kunci scroll, halaman di
  // belakangnya ikut bergeser saat mereka menggulir poster yang lebih tinggi
  // dari layar, sehingga posisi bacanya hilang begitu poster ditutup. Pola yang
  // sama dipakai menu layar penuh di components/Navbar.tsx.
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  return (
    <>
      {SECTIONS.map((section) => (
        <section
          key={section.id}
          id={section.id}
          data-reveal
          className="py-24 px-gutter max-w-container-max mx-auto"
        >
          <div className="text-center mb-16">
            <Eyebrow tone="secondary">{section.eyebrow}</Eyebrow>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-primary tracking-tight">
              {section.title}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {section.posters.map((poster) => (
              <button
                key={poster.src}
                type="button"
                onClick={() => setActive(poster)}
                className="group relative aspect-[210/297] rounded-2xl overflow-hidden shadow-xl shadow-black/10 text-left bg-white"
              >
                <Image
                  src={poster.src}
                  alt={poster.alt}
                  fill
                  sizes="(min-width: 640px) 45vw, 90vw"
                  className="object-contain transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 flex items-center justify-between">
                  <span className="text-white font-bold text-sm">{poster.label}</span>
                  <span className="material-symbols-outlined text-white text-lg">zoom_in</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.alt}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            onClick={() => setActive(null)}
            className="absolute top-4 right-4 sm:top-8 sm:right-8 text-white/80 hover:text-white transition-colors"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined text-3xl">close</span>
          </button>
          <div
            className="relative w-full max-w-lg aspect-[210/297] max-h-full"
            onClick={(event) => event.stopPropagation()}
          >
            <Image src={active.src} alt={active.alt} fill sizes="90vw" className="object-contain" />
          </div>
        </div>
      )}
    </>
  );
}
