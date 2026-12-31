import type { Metadata } from "next";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Hero from "@/components/Hero";
import HeroLebaran from "@/components/lebaran/HeroLebaran";
import IntentGrid from "@/components/IntentGrid";
import Facilities from "@/components/Facilities";
import FamilyFocus from "@/components/FamilyFocus";
import MenuShowcase from "@/components/MenuShowcase";
import Testimonials from "@/components/Testimonials";
import Articles from "@/components/Articles";
import LocationContact from "@/components/LocationContact";
import { lebaranAktif } from "@/lib/musim";

/**
 * Yang dibungkus dynamic() hanya section yang berupa client component —
 * cuma itu yang benar-benar punya JavaScript untuk ditunda ke chunk terpisah.
 *
 * Enam section lainnya (Facilities, FamilyFocus, MenuShowcase, Testimonials,
 * Articles, LocationContact) dulu ikut dibungkus juga, padahal semuanya server
 * component: HTML-nya dirender di server dan tidak ada satu byte pun JS-nya
 * yang sampai ke browser, jadi tidak ada yang bisa ditunda. Membungkusnya
 * hanya menambah lapisan lazy tanpa efek, dan menyamarkan mana section yang
 * sebenarnya membawa beban ke client.
 */
const WorkMeeting = dynamic(() => import("@/components/WorkMeeting"));
const CollaborationForm = dynamic(() => import("@/components/CollaborationForm"));
const Gallery = dynamic(() => import("@/components/Gallery"));
const FAQ = dynamic(() => import("@/components/FAQ"));

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const lebaran = lebaranAktif();
  return (
    <>
      {lebaran ? <HeroLebaran musim={lebaran} /> : <Hero />}
      <IntentGrid />
      <Facilities />
      <FamilyFocus />
      <WorkMeeting />
      <CollaborationForm />
      <MenuShowcase />
      <Gallery />
      <Testimonials />
      <FAQ />
      <Suspense fallback={null}>
        <Articles />
      </Suspense>
      <LocationContact />
    </>
  );
}
