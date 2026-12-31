import type { Metadata } from "next";
import KartuTempat from "@/components/ramadhan/KartuTempat";
import MenuBerbuka from "@/components/ramadhan/MenuBerbuka";
import ReservasiRamadhan from "@/components/ramadhan/ReservasiRamadhan";
import RooftopSenja from "@/components/ramadhan/RooftopSenja";
import UntaianLampu from "@/components/ramadhan/UntaianLampu";
import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";
import { MUSIM, ramadhanBerikutnya, tanggalWib } from "@/lib/musim";
import { RAMADHAN_TAYANG, TEMPAT_RAMADHAN } from "@/lib/ramadhan";

const TITLE = "Buka Bersama Ramadhan di Tegal | Kalih Signature";
const DESCRIPTION =
  "Reservasi buka bersama di Kalih Signature Tegal: rooftop, taman rindang, ruang dalam, dan meeting room privat hingga 20 orang.";

// Tanggal paling awal di form maju sendiri, dan reservasinya tertutup sesudah Ramadhan.
export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const terbuka = RAMADHAN_TAYANG && ramadhanBerikutnya() !== null;
  const images = [{ url: "/images-gallery/a.2.2.webp", width: 1506, height: 1044 }];
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/ramadhan" },
    openGraph: { title: TITLE, description: DESCRIPTION, url: "/ramadhan", siteName: "Kalih Signature", locale: "id_ID", type: "website", images },
    ...(terbuka ? {} : { robots: { index: false } }),
  };
}

export default function RamadhanPage() {
  const musim = ramadhanBerikutnya();
  const { hijriah, ramadhan } = musim ?? MUSIM[MUSIM.length - 1];
  const hariIni = tanggalWib();

  return (
    // Satu malam dari hero sampai form: tidak ada section berlatar terang di antaranya.
    <div className="bg-malam text-krem">
      <header className="relative flex min-h-svh items-end">
        <RooftopSenja
          judul={
            <div className="hero-settle mx-auto max-w-container-max px-gutter [text-shadow:0_0_1.5rem_rgb(11_31_24/0.8)]">
              <p className="font-display text-2xl font-bold text-white sm:text-3xl lg:text-4xl very-short:text-xl">
                Ramadhan {hijriah} H
              </p>
              <h1 className="mt-2 font-display text-[min(14vw,9svh)] font-bold leading-[0.95] tracking-[-0.035em] text-krem sm:text-[min(10.8vw,18svh,9.6rem)] very-short:text-[6.4vw]">
                <span className="block very-short:inline">Buka bersama</span> di rooftop Kalih
              </h1>
            </div>
          }
        />
        <div className="relative mx-auto w-full max-w-container-max px-gutter pb-6 sm:pb-14 very-short:pb-5">
          <p className="hero-settle max-w-md text-lg leading-relaxed text-krem sm:text-xl very-short:max-w-none very-short:text-base">
            {musim
              ? "Datang selagi langit terang, lalu tunggu magrib di bawah lampu."
              : `Reservasi Ramadhan ${hijriah} H sudah ditutup. Tempatnya tetap bisa dipesan setiap hari.`}
          </p>
          <div className="hero-enter mt-5 flex flex-wrap gap-3 sm:mt-7 sm:gap-4 very-short:mt-3" style={{ animationDelay: "120ms" }}>
            <a
              href={musim ? "#reservasi" : WHATSAPP_RESERVATION_URL}
              className="rounded-full bg-white px-7 py-3.5 font-bold text-primary transition-colors hover:bg-white/90 sm:px-8 sm:py-4 very-short:py-3"
            >
              {musim ? "Reservasi Buka Bersama" : "Reservasi via WhatsApp"}
            </a>
            <a
              href="#menu"
              className="rounded-full border border-krem/50 px-7 py-3.5 font-bold transition-colors hover:border-white hover:bg-white/10 sm:px-8 sm:py-4 very-short:py-3"
            >
              Lihat Menunya
            </a>
          </div>
        </div>
      </header>

      <div className="pt-10 sm:pt-16">
        <UntaianLampu />
      </div>
      <MenuBerbuka />

      <UntaianLampu />
      <section id="reservasi" className="scroll-mt-16 pb-24 pt-10 sm:pb-32">
        <div className="mx-auto max-w-container-max px-gutter">
          {musim ? (
            <>
              <h2 className="mb-12 max-w-4xl font-display text-5xl font-bold leading-none tracking-tight text-balance sm:mb-16 sm:text-6xl lg:text-7xl">
                Reservasi buka bersama
              </h2>
              <ReservasiRamadhan
                tanggalMin={hariIni > ramadhan.mulai ? hariIni : ramadhan.mulai}
                tanggalMax={ramadhan.selesai}
              />
            </>
          ) : (
            <>
              <h2 className="mb-12 max-w-4xl font-display text-5xl font-bold leading-none tracking-tight text-balance sm:text-6xl">
                Tempatnya bisa dipesan setiap hari
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {TEMPAT_RAMADHAN.map((tempat) => (
                  <li key={tempat.nama} className="relative aspect-[4/3] overflow-hidden rounded-3xl">
                    <KartuTempat tempat={tempat} nyala />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
