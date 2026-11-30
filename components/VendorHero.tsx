import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";

// Tiga hal yang dijanjikan poster kampanyenya, ditulis ulang sebagai teks:
// isi poster seluruhnya bitmap, jadi tanpa ini tidak ada satu pun kata kunci
// kampanye ini yang bisa dibaca mesin pencari.
const BENEFITS = [
  {
    icon: "handshake",
    title: "Project bersama",
    description: "Menggarap wedding, lamaran, dan acara korporat di venue Kalih Signature.",
  },
  {
    icon: "campaign",
    title: "Promosi bersama",
    description: "Tampil di kanal media sosial Kalih Signature lewat acara yang dikerjakan bareng.",
  },
  {
    icon: "schedule",
    title: "Kerja sama jangka panjang",
    description: "Masuk daftar vendor rekomendasi yang ditawarkan ke tamu yang bertanya.",
  },
];

export default function VendorHero() {
  return (
    // Dulu data-reveal, padahal section ini yang paling atas di halamannya:
    // ScrollReveal baru berjalan setelah hidrasi, jadi seluruh isi layar pertama
    // (judul, poster, tombol formulir) tetap opacity 0 sampai JavaScript selesai
    // diunduh. Sekarang memakai pola kepala halaman yang berjalan dari CSS saja:
    // kartunya sudah terlihat sejak frame pertama dan cuma bergeser, isi kolom
    // kanannya memudar menyusul. Aturannya di komentar .hero-settle di
    // globals.css.
    <section className="px-gutter max-w-container-max mx-auto pt-24 sm:pt-32 pb-12 sm:pb-16">
      <div className="hero-settle bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-16 border border-outline-variant shadow-2xl shadow-primary/5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 md:gap-16 items-center">
          {/* 4/5 itu rasio berkasnya persis (1080x1350). Seluruh teks kampanyenya
              ikut tercetak di dalam gambar, jadi potongan sekecil apa pun
              langsung memakan barisnya. */}
          <div className="relative aspect-[4/5] w-full max-w-sm mx-auto md:max-w-none rounded-2xl overflow-hidden border-4 border-primary/10 shadow-lg">
            <Image
              src="/vendor/vendor-poster-v1.webp"
              alt="Poster Vendor Partner Wanted Kalih Signature: membuka kolaborasi dengan vendor catering, wedding planner, dan lamaran planner di Tegal dan sekitarnya."
              fill
              priority
              // Di bawah md lebarnya dikunci max-w-sm (384px); di atas itu
              // kolomnya separuh container 1280px dikurangi padding kartu.
              sizes="(max-width: 768px) 384px, 560px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col items-start text-left gap-6">
            <div>
              <Eyebrow>Open Collaboration</Eyebrow>
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-primary tracking-tight leading-tight text-balance">
                Jadi Vendor Partner Kalih Signature
              </h1>
              <p className="text-secondary text-base sm:text-lg mt-4 leading-relaxed">
                Punya jasa catering, wedding &amp; engagement planner, dekorasi, atau layanan event
                lainnya? Yuk, kenalan dan buka peluang kolaborasi bersama Kalih Signature.
              </p>
            </div>

            <ul
              className="hero-enter space-y-4 w-full border-y border-outline-variant py-5"
              style={{ animationDelay: "120ms" }}
            >
              {BENEFITS.map((benefit) => (
                <li key={benefit.title} className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-lg mt-0.5">
                    {benefit.icon}
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-primary">
                      {benefit.title}
                    </p>
                    <p className="text-secondary text-sm mt-1">{benefit.description}</p>
                  </div>
                </li>
              ))}
            </ul>

            {/* Poster di sebelah kiri sudah mengajak mendaftar, tapi ajakannya
                cuma gambar. Tautan ini yang membawa pengunjung ke formulirnya. */}
            <a
              href="#daftar"
              style={{ animationDelay: "240ms" }}
              className="hero-enter inline-block bg-primary text-on-primary px-8 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest transition-transform hover:scale-105 active:scale-95"
            >
              Isi Formulir Vendor
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
