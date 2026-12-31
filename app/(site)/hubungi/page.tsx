import type { Metadata } from "next";
import HubungiHero from "@/components/HubungiHero";
import HubungiQuickActions from "@/components/HubungiQuickActions";
import HubungiPesanAntar from "@/components/HubungiPesanAntar";
import HubungiPromo from "@/components/HubungiPromo";
import HubungiLinkGrid from "@/components/HubungiLinkGrid";
import HubungiSocials from "@/components/HubungiSocials";
import HubungiLocation from "@/components/HubungiLocation";
import HubungiHeroLebaran from "@/components/lebaran/HubungiHeroLebaran";
import { lebaranAktif, promosiRamadhan } from "@/lib/musim";
import { RAMADHAN_TAYANG } from "@/lib/ramadhan";
import { getPromoAktif } from "@/lib/sanity/promo";

export const metadata: Metadata = {
  title: "Hubungi Kami | Kalih Signature",
  alternates: { canonical: "/hubungi" },
  description:
    "Semua tautan penting Kalih Signature dalam satu halaman: reservasi WhatsApp, pesan antar, promo, menu, meeting room, event, rooftop, sosial media, dan lokasi di Tegal.",
};

// Flyer promo dan tampilan Lebaran muncul dan hilang menurut tanggal, tanpa deploy.
export const revalidate = 60;

export default async function HubungiPage() {
  const lebaran = lebaranAktif();
  // Promosi buka bersama berhenti begitu ucapan Lebaran tampil, walau tanggalnya beririsan sehari.
  const ramadhan = RAMADHAN_TAYANG && !lebaran && promosiRamadhan() !== null;
  const promos = await getPromoAktif();

  return (
    <>
      {lebaran ? <HubungiHeroLebaran musim={lebaran} /> : <HubungiHero />}
      <HubungiQuickActions ramadhan={ramadhan} />
      <HubungiPesanAntar />
      <HubungiPromo promos={promos} />
      <HubungiLinkGrid />
      <HubungiSocials />
      <HubungiLocation />
    </>
  );
}
