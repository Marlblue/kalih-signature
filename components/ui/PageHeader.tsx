import Eyebrow from "@/components/ui/Eyebrow";

type PageHeaderProps = {
  eyebrow: string;
  title: React.ReactNode;
  description: React.ReactNode;
  centered?: boolean;
};

export default function PageHeader({ eyebrow, title, description, centered }: PageHeaderProps) {
  return (
    <div
      className={`pt-24 sm:pt-32 pb-16 px-gutter max-w-container-max mx-auto ${centered ? "text-center" : ""}`}
    >
      {/* Pola masuknya sama dengan hero halaman depan: judul terlihat sejak
          frame pertama dan cuma bergeser, deskripsinya memudar menyusul.
          Aturannya di komentar .hero-settle di globals.css. */}
      <Eyebrow className="mb-4 hero-settle">{eyebrow}</Eyebrow>
      <h1
        className={`hero-settle font-display text-4xl sm:text-5xl font-bold text-primary tracking-tight ${
          centered ? "" : "max-w-2xl"
        }`}
      >
        {title}
      </h1>
      <p
        className={`hero-enter text-secondary text-lg mt-4 max-w-xl ${centered ? "mx-auto" : ""}`}
        style={{ animationDelay: "120ms" }}
      >
        {description}
      </p>
    </div>
  );
}
