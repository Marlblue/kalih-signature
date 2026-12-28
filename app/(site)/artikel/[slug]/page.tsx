import type { Metadata } from "next";
import HeroImage from "@/components/ui/HeroImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { getAllArticleSlugs, getArticleBySlug, getOtherArticles } from "@/lib/sanity/queries";
import { coverSource } from "@/lib/sanity/image";
import { SITE_URL } from "@/lib/constants";
import { serializeJsonLd } from "@/lib/json-ld";
import { safeExternalHref } from "@/lib/safe-href";
import ArticleCover from "@/components/ui/ArticleCover";
import ArtikelNewsletter from "@/components/ArtikelNewsletter";

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
};

const ptComponents: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="text-secondary leading-relaxed text-lg">{children}</p>,
    h2: ({ children }) => (
      <h2 className="font-display text-2xl font-bold text-primary mt-4">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="font-display text-xl font-bold text-primary mt-2">{children}</h3>
    ),
    // Studio cuma menawarkan h2/h3, tapi artikel yang ditulis lewat API tidak melewati
    // daftar style itu dan sudah ada yang memakai h1. Perender bawaannya mengeluarkan <h1>
    // polos tanpa gaya, sehingga judul artikel bukan lagi satu-satunya h1 di halaman.
    h1: ({ children }) => (
      <h2 className="font-display text-2xl font-bold text-primary mt-4">{children}</h2>
    ),
    h4: ({ children }) => (
      <h3 className="font-display text-xl font-bold text-primary mt-2">{children}</h3>
    ),
    // Style lain tanpa entri di sini jatuh ke perender bawaan @portabletext/react. Untuk
    // kutipan itu berarti tampil persis seperti kalimat di sekitarnya, tanpa error apa pun.
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-primary/30 pl-5 italic text-secondary text-lg leading-relaxed">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc pl-6 text-secondary leading-relaxed text-lg space-y-2">{children}</ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal pl-6 text-secondary leading-relaxed text-lg space-y-2">{children}</ol>
    ),
  },
  marks: {
    link: ({ children, value }) => (
      <a
        // Disaring, bukan dipakai apa adanya: href di sini datang dari dataset
        // Sanity, dan "javascript:..." masih dirender React (diperingatkan,
        // belum diblokir). Validasi di Studio tidak menutupnya karena pemegang
        // SANITY_API_TOKEN menulis langsung ke dataset tanpa melewatinya.
        href={safeExternalHref(value?.href)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2"
      >
        {children}
      </a>
    ),
    strong: ({ children }) => <strong className="font-bold text-on-surface">{children}</strong>,
  },
};

export async function generateStaticParams() {
  const slugs = await getAllArticleSlugs();
  return slugs.map((slug) => ({ slug }));
}

/**
 * Apakah slug ini memang milik artikel yang ada, diperiksa sebelum query apa
 * pun yang membawa `$slug`.
 *
 * Rute ini menerima slug apa saja (dynamicParams bawaannya true, dan memang
 * harus begitu supaya artikel baru tampil lewat ISR tanpa deploy). Sebelumnya
 * slug karangan langsung dibawa ke getArticleBySlug dan getOtherArticles:
 * dua query yang parameternya selalu berbeda, jadi tidak pernah kena cache CDN
 * Sanity dan semuanya sampai ke API. Itu celah yang sama yang sudah ditutup
 * untuk "?q=" dan "?page=" di /artikel (lihat PER_ARTICLE_QUERY), hanya lewat
 * pintu lain: cukup satu skrip yang meminta /artikel/<acak> berulang kali.
 *
 * Daftar slug diambil dengan query tanpa parameter, sama persis untuk semua
 * pengunjung, jadi dilayani cache Next dan tidak bisa dipaksa meleset. Slug yang
 * tidak ada di sana berhenti sebagai 404 tanpa satu pun query unik.
 *
 * Pagu per-IP sengaja tidak dipakai di sini: halaman ini di-cache ISR, dan
 * `headers()` untuk membaca IP akan membuatnya dirender per permintaan.
 */
async function articleExists(slug: string): Promise<boolean> {
  const slugs = await getAllArticleSlugs();
  return slugs.includes(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!(await articleExists(slug))) {
    return {};
  }

  const article = await getArticleBySlug(slug);

  if (!article) {
    return {};
  }

  // SEO Title ditulis lengkap oleh editor (batas 60 karakternya sudah termasuk
  // nama brand kalau mau disebut), jadi akhiran "| Kalih Signature" hanya
  // ditambahkan ke judul artikel biasa.
  const seo = article.seo ?? {};
  const title = seo.seoTitle || `${article.title} | Kalih Signature`;
  const description = seo.metaDescription || article.excerpt;
  const ogTitle = seo.ogTitle || title;
  const ogDescription = seo.ogDescription || description;
  const keywords = [seo.focusKeyword, ...(seo.secondaryKeywords ?? [])].filter(
    (k): k is string => Boolean(k)
  );
  // Gambar sampulnya dipakai ulang sebagai preview saat tautan artikel dibagikan
  // ke WhatsApp/Instagram; tanpa ini yang muncul adalah foto hero homepage untuk
  // semua artikel, karena itu yang diwarisi dari app/layout.tsx.
  //
  // Artikel tanpa sampul membiarkan bagian gambarnya kosong, dan warisan dari
  // layout itulah yang kembali dipakai. Sebelumnya baris ini melempar, dan
  // karena generateMetadata berjalan sebelum halamannya, yang gagal adalah
  // seluruh halaman artikel, bukan cuma preview tautannya.
  const cover = coverSource(article.coverImage, 1200, 630);

  return {
    title,
    description,
    ...(keywords.length > 0 && { keywords }),
    alternates: { canonical: `/artikel/${article.slug}` },
    openGraph: {
      type: "article",
      title: ogTitle,
      description: ogDescription,
      url: `${SITE_URL}/artikel/${article.slug}`,
      ...(cover && {
        images: [{ url: cover.src, width: 1200, height: 630, alt: cover.alt }],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.twitterTitle || ogTitle,
      description: seo.twitterDescription || ogDescription,
      ...(cover && { images: [cover.src] }),
    },
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;

  // Diperiksa lebih dulu supaya slug karangan tidak ikut memicu dua query di
  // bawah (lihat articleExists). `cache()` membuat daftar slug yang sudah
  // diambil generateMetadata tidak diminta ulang di sini.
  if (!(await articleExists(slug))) {
    notFound();
  }

  // Berbarengan, bukan berurutan: daftar "Artikel Lainnya" cuma perlu slug
  // yang sedang dibuka untuk dikecualikan — dan itu sudah ada di URL, tidak
  // perlu menunggu dokumennya datang dulu. (getArticleBySlug sendiri sudah
  // dipanggil generateMetadata; `cache()` di lib/sanity/queries.ts yang
  // membuat panggilan kedua ini tidak menembak Sanity lagi.)
  const [article, otherArticles] = await Promise.all([
    getArticleBySlug(slug),
    getOtherArticles(slug, 3),
  ]);

  if (!article) {
    notFound();
  }

  const cover = coverSource(article.coverImage, 1200, 630);

  // Penanda untuk mesin pencari bahwa halaman ini sebuah artikel — yang membuka
  // peluang tampil sebagai hasil kaya, bukan sekadar tautan biru biasa.
  //
  // `image` dihilangkan sama sekali kalau artikelnya tidak bergambar, bukan
  // diisi string kosong: schema.org memperlakukan properti yang tidak ada
  // sebagai tidak diketahui, sementara nilai kosong adalah nilai yang salah.
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.seo?.metaDescription || article.excerpt,
    ...(cover && { image: cover.src }),
    // Tanggal yang sama dengan yang tampil di kartu (coalesce publishedAt dan
    // _createdAt di queries.ts). Tanpa datePublished, Google menebak sendiri
    // dan sering memilih tanggal yang salah untuk cuplikan hasil pencarian.
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    mainEntityOfPage: `${SITE_URL}/artikel/${article.slug}`,
    author: { "@type": "Organization", name: "Kalih Signature" },
    publisher: {
      "@type": "Organization",
      name: "Kalih Signature",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logos-navbar/kalih-logo-square.png`,
      },
    },
  };

  // Isian setengah jadi (cuma pertanyaan, atau cuma jawaban) dibuang: Question
  // tanpa acceptedAnswer membuat seluruh blok FAQPage ditolak Google.
  const faq = (article.seo?.faq ?? []).filter((item) => item?.question && item?.answer);

  return (
    <div className="pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      {/* FAQ tidak ditampilkan ke pembaca, hanya dikirim sebagai FAQ schema,
          mengikuti keputusan yang sama di nawwaf_friends. Jawabannya datang
          dari Sanity: serializeJsonLd yang meng-escape "<". */}
      {faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faq.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            }),
          }}
        />
      )}
      {/* Pola masuknya sama dengan hero halaman depan (aturannya di komentar
          .hero-settle di globals.css): tautan kembali, topik, dan judul
          terlihat sejak frame pertama, ringkasannya memudar menyusul. */}
      <div className="pt-24 sm:pt-32 pb-10 px-gutter max-w-3xl mx-auto">
        <Link
          href="/artikel"
          className="hero-settle inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-primary mb-8"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Kembali ke Artikel
        </Link>
        <span className="hero-settle text-xs font-bold uppercase tracking-widest text-primary block mb-4">
          {article.topic}
        </span>
        <h1 className="hero-settle font-display text-3xl sm:text-4xl md:text-5xl font-bold text-primary tracking-tight mb-4">
          {article.title}
        </h1>
        <p className="hero-enter text-secondary text-lg" style={{ animationDelay: "120ms" }}>
          {article.excerpt}
        </p>
      </div>

      {/* Blok sampulnya ikut hilang seluruhnya kalau artikelnya tidak bergambar,
          bukan menyisakan kotak kosong setinggi 16:9 di antara judul dan isi
          tulisan. Di halaman artikel wadah itu tidak menahan tata letak apa pun,
          jadi tidak ada alasan mempertahankannya seperti di kartu grid. */}
      {cover && (
        <div className="px-gutter max-w-5xl mx-auto mb-12">
          <div className="relative aspect-video rounded-2xl overflow-hidden">
            {/* Cuma mengendap, tanpa pudar: sampul ini kandidat LCP halaman
                artikel (lihat komentar .hero-image-settle di globals.css). */}
            <HeroImage
              src={cover.src}
              alt={cover.alt}
              sizes="(min-width: 1024px) 1024px, 100vw"
              fetchPriority="high"
            />
          </div>
        </div>
      )}

      <div className="px-gutter max-w-3xl mx-auto flex flex-col gap-6">
        <PortableText value={article.content} components={ptComponents} />
      </div>

      {otherArticles.length > 0 && (
        <div className="px-gutter max-w-container-max mx-auto mt-24">
          <h2 className="font-display text-2xl font-bold text-primary mb-8">
            Artikel Lainnya
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {otherArticles.map((item) => (
              <Link key={item.slug} href={`/artikel/${item.slug}`} className="group block">
                <div className="relative aspect-video rounded-2xl overflow-hidden mb-4 bg-surface">
                  <ArticleCover
                    cover={item.coverImage}
                    width={800}
                    height={450}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      )}

      <ArtikelNewsletter />
    </div>
  );
}
