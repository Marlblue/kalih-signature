import Image from "next/image";
import Link from "next/link";

export default function LegalClinicTeaser() {
  // bg-surface tidak dipakai di sini walau itu warna "beda" standarnya section
  // lain: nilainya #fcf9f8 sedangkan --background #ffffff, jadi di section yang
  // isinya cuma satu kartu bedanya tidak kelihatan. Tint primary yang dipakai,
  // sekalian membedakan teaser ini dari section reguler, dan kartunya yang
  // bg-surface jadi menonjol di atasnya.
  return (
    <section data-reveal className="py-10 sm:py-24 px-gutter bg-primary/10">
      {/* Sengaja lebih sempit daripada max-w-container-max yang dipakai section
          lain di home, supaya kartunya tidak terbaca memanjang. */}
      <div className="max-w-5xl mx-auto">
        {/* Seluruh kartunya satu tautan, bukan cuma tombolnya. Di mobile
            bentuknya jadi sama persis dengan baris Legal Clinic di /hubungi:
            gambar kecil, teks pendek, panah di kanan. Karena itu tombol "Daftar
            Sekarang" di bawah harus span, bukan Link: anchor di dalam anchor
            tidak valid. */}
        <Link
          href="/hubungi/legal-clinic"
          className="group bg-surface rounded-2xl sm:rounded-3xl overflow-hidden border border-primary/5 shadow-lg md:shadow-xl flex items-center gap-4 p-4 md:gap-10 md:p-10 transition-all hover:border-primary/20 hover:shadow-xl hover:-translate-y-0.5 active:scale-[0.99]"
        >
          {/* 96px di mobile, dan itu memang cuma dekoratif: lebar asli posternya
              1080px dengan teks isi setinggi ~36px, jadi di lebar berapa pun
              yang muat di kartu mendatar teksnya tidak akan terbaca. Versi
              sebelumnya membesarkannya ke 220px justru dengan alasan
              keterbacaan, padahal di 220px teksnya tetap jatuh ke ~7px dan
              kartunya jadi lima kali lebih tinggi. Yang menyampaikan isinya di
              sini teks di sebelahnya, bukan gambarnya. */}
          <div className="relative aspect-[108/125] w-24 shrink-0 md:w-1/3 rounded-lg md:rounded-xl overflow-hidden">
            <Image
              src="/legal-clinic/legal-clinic-poster-v2.webp"
              alt="Poster Legal Clinic Kalih Signature: gratis konsultasi permasalahan hukum bersama pakar dan praktisi hukum berpengalaman lebih dari 30 tahun."
              fill
              // Kartunya dibatasi max-w-5xl (1024px) dikurangi padding, jadi
              // kolom gambarnya tidak pernah lebih dari ~320px di desktop.
              sizes="(min-width: 768px) 320px, 96px"
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 flex flex-col items-start text-left">
            <h2 className="font-display text-base md:text-4xl font-bold text-primary leading-tight md:leading-tight md:mb-6">
              Legal Clinic di Kalih Signature
            </h2>
            {/* Keterangan panjangnya cuma muncul di desktop: di kolom sempit
                sebelah gambar 96px, kalimat penuhnya melebar jauh ke bawah dan
                kartunya tidak lagi sejajar tinggi gambarnya. */}
            <p className="text-xs md:text-lg text-secondary leading-snug md:leading-relaxed mt-1.5 md:mt-0 md:mb-10">
              Gratis konsultasi hukum privat 30 menit
              <span className="hidden md:inline">
                {" "}
                bersama pakar dan praktisi hukum berpengalaman lebih dari 30 tahun
              </span>
              .
            </p>
            <span className="hidden md:inline-flex items-center gap-2 bg-primary text-on-primary px-8 py-4 rounded-2xl font-bold transition-transform group-hover:scale-105">
              Daftar Sekarang
              <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
            </span>
          </div>

          {/* md:hidden dipasang di wrapper, bukan di ikonnya sendiri: aturan
              `html.icons-ready .material-symbols-outlined { display:inline-block }`
              di globals.css spesifisitasnya mengalahkan utility hidden, jadi
              panahnya tetap tampil di desktop kalau ditempel langsung. */}
          <span className="shrink-0 md:hidden">
            <span className="material-symbols-outlined text-sm text-primary transition-transform group-hover:translate-x-1">
              arrow_forward_ios
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
}
