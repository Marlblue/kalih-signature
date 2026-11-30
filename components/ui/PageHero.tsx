import HeroImage from "@/components/ui/HeroImage";

type PageHeroProps = {
  image: { src: string; alt: string };
  eyebrow: string;
  title: React.ReactNode;
  description: React.ReactNode;
  children: React.ReactNode;
};

export default function PageHero({ image, eyebrow, title, description, children }: PageHeroProps) {
  return (
    <header className="relative min-h-[70vh] flex items-center pt-20 pb-16 sm:pt-24 sm:pb-10">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <HeroImage src={image.src} alt={image.alt} sizes="100vw" fetchPriority="high" />
        <div className="absolute inset-0 hero-gradient" />
      </div>
      <div className="relative z-10 px-gutter max-w-container-max mx-auto w-full text-white">
        {/* Pola masuknya sama dengan hero halaman depan (aturannya di komentar
            .hero-settle di globals.css): eyebrow dan judul sudah terlihat sejak
            frame pertama dan cuma bergeser, sisanya memudar menyusul. */}
        <div className="max-w-2xl">
          <span className="hero-settle text-sm font-bold tracking-[0.3em] uppercase mb-4 block">
            {eyebrow}
          </span>
          <h1 className="hero-settle font-display text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight tracking-tight">
            {title}
          </h1>
          {/* text-white/90, bukan opacity-90: .hero-enter menganimasikan opacity
              sampai 1, dan nilai akhir keyframe menang atas kelas biasa, jadi
              opacity-90 akan diam-diam hilang begitu animasinya selesai. */}
          <p
            className="hero-enter text-base sm:text-lg mb-10 max-w-xl text-white/90 leading-relaxed font-light"
            style={{ animationDelay: "120ms" }}
          >
            {description}
          </p>
          <div className="hero-enter" style={{ animationDelay: "240ms" }}>
            {children}
          </div>
        </div>
      </div>
    </header>
  );
}
