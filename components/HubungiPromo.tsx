import SanityImage from "@/components/ui/SanityImage";
import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";
import { safeExternalHref } from "@/lib/safe-href";
import { urlFor } from "@/lib/sanity/image";
import type { Promo } from "@/lib/sanity/promo";

const LEBAR_MAKS = 1080;

/**
 * Flyer promo dari Studio. Gambarnya tampil utuh dengan rasio aslinya, karena syarat promo
 * biasanya tertulis kecil di tepi bawah dan akan hilang kalau dipotong ke rasio seragam.
 */
export default function HubungiPromo({ promos }: { promos: Promo[] }) {
  if (promos.length === 0) return null;
  const satu = promos.length === 1;

  return (
    <section aria-labelledby="judul-promo" className="mx-auto mb-10 max-w-xl">
      <h2 id="judul-promo" className="mb-4 px-gutter font-display text-2xl font-bold tracking-tight text-primary">
        Promo di Kalih
      </h2>
      {/* Lebih dari satu: digeser ke samping, dan flyer berikutnya sengaja mengintip di tepi
          kanan sebagai tanda masih ada yang lain. */}
      <ul className="no-scrollbar flex snap-x snap-mandatory scroll-px-6 items-start gap-4 overflow-x-auto px-gutter pb-2">
        {promos.map((promo) => (
          <li key={promo._id} className={`shrink-0 snap-start ${satu ? "w-full" : "w-[82%]"}`}>
            <a
              href={
                safeExternalHref(promo.tautan) ??
                `${WHATSAPP_RESERVATION_URL}&text=${encodeURIComponent(`Halo Kalih Signature, saya mau tanya promo "${promo.judul}".`)}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="group block"
            >
              <SanityImage
                src={urlFor(promo.gambar).width(LEBAR_MAKS).url()}
                alt={promo.gambar.alt ?? promo.judul}
                width={LEBAR_MAKS}
                height={Math.round((LEBAR_MAKS * promo.tinggi) / promo.lebar)}
                sizes="(min-width: 640px) 528px, 90vw"
                className="h-auto w-full rounded-2xl border border-outline-variant"
              />
              <span className="mt-3 flex items-center justify-between gap-3 font-bold text-primary">
                <span className="underline-offset-4 group-hover:underline">{promo.judul}</span>
                <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1">
                  arrow_forward_ios
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
