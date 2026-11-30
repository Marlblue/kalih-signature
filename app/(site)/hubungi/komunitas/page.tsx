import type { Metadata } from "next";
import PageHeader from "@/components/ui/PageHeader";
import HubungiCommunityForm from "@/components/HubungiCommunityForm";

export const metadata: Metadata = {
  title: "Ajukan Kolaborasi Komunitas | Kalih Signature",
  alternates: { canonical: "/hubungi/komunitas" },
  description:
    "Ajukan kolaborasi komunitas bersama Kalih Signature Tegal. Ceritakan profil komunitas dan rencana kegiatan Anda, tim kami akan meninjau setiap pengajuan yang masuk.",
};

export default function KomunitasPage() {
  return (
    <>
      <PageHeader
        centered
        eyebrow="Community Partnership"
        title="Kolaborasi Komunitas"
        description="Gathering, workshop, hingga aktivitas komunitas bersama Kalih Signature."
      />
      <HubungiCommunityForm />
    </>
  );
}
