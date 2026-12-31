import Image from "next/image";
import PesanAntarForm from "@/components/PesanAntarForm";
import { GojekIcon } from "@/components/icons/BrandIcons";
import { GOFOOD_URL } from "@/lib/constants";
import { PESAN_LANGSUNG_TAYANG } from "@/lib/pesan-antar";

const PILIHAN =
  "group flex min-h-18 w-full items-center gap-4 rounded-xl px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * Pesan antar di /hubungi: lewat GoFood, atau langsung ke admin.
 *
 * Form-nya di balik <details>, bukan halaman sendiri: pengunjung linkhub datang untuk mengeklik
 * satu tautan, dan form yang selalu terbuka mendorong semua tautan lain keluar layar.
 */
export default function HubungiPesanAntar() {
  return (
    <section
      id="pesan-antar"
      aria-labelledby="judul-pesan-antar"
      className="mx-auto mb-10 max-w-xl scroll-mt-20 px-gutter"
    >
      <div className="overflow-hidden rounded-2xl bg-primary text-on-primary">
        <div className="relative aspect-[16/10]">
          <Image
            src="/images-gallery/f2.2.webp"
            alt="Rice bowl, mie kuah, dan minuman Kalih di atas meja kayu"
            fill
            sizes="(min-width: 576px) 528px, 90vw"
            className="object-cover"
          />
          {/* Foto melebur ke hijau kartunya, supaya judul di bawahnya tidak terpotong tepi foto. */}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-primary to-transparent" />
        </div>
        <div className="relative -mt-4 px-4 pb-4 sm:px-6 sm:pb-6">
          <h2 id="judul-pesan-antar" className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Pesan Antar
          </h2>
          <p className="mb-5 mt-2 text-white/90">Menu Kalih, dinikmati di tempat Anda.</p>

          <a
            href={GOFOOD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${PILIHAN} bg-white text-primary hover:bg-white/90`}
          >
            <GojekIcon className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span className="grow">
              <span className="block font-bold">Pesan di GoFood</span>
              <span className="block text-sm text-secondary">Lewat aplikasi Gojek</span>
            </span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined shrink-0 text-base transition-transform group-hover:translate-x-1"
            >
              arrow_forward_ios
            </span>
          </a>

          {PESAN_LANGSUNG_TAYANG && (
            <details className="group/form mt-3">
              <summary
                className={`${PILIHAN} cursor-pointer list-none border border-white/60 hover:bg-white/10 [&::-webkit-details-marker]:hidden`}
              >
                <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-[28px]">
                  delivery_dining
                </span>
                <span className="grow">
                  <span className="block font-bold">Pesan langsung ke Kalih</span>
                  <span className="block text-sm text-white/90">Pilih menu di sini, kirim lewat WhatsApp</span>
                </span>
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined shrink-0 transition-transform group-open/form:rotate-180"
                >
                  expand_more
                </span>
              </summary>
              {/* Panelnya dilebarkan sampai hampir ke tepi kartu: di layar 320px tiap piksel
                  menentukan apakah dua nama menu muat sebaris. */}
              <div className="-mx-2 mt-4 rounded-xl bg-surface p-4 text-on-surface sm:mx-0 sm:p-6">
                <PesanAntarForm />
              </div>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
