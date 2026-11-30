import type { Image, PortableTextBlock } from "sanity";

/**
 * Artikel sebagaimana dipakai kartu dan daftar: judul, excerpt, sampul, tanggal
 * — tanpa `content`.
 *
 * Badan artikel sengaja bukan bagian dari tipe ini. Sebelumnya semua query
 * memakai satu projection yang menyertakan `content`, sehingga grid /artikel,
 * "Artikel Lainnya", dan blok artikel di homepage sama-sama mengunduh Portable
 * Text lengkap dari Sanity hanya untuk menampilkan judul dan excerpt — di
 * /artikel yang dinamis, itu terjadi di tiap kunjungan. Dengan tipe yang
 * dipisah, TypeScript yang menahan kalau suatu saat ada kartu yang menyentuh
 * `content` lagi: field-nya memang tidak ada di sana.
 */
/**
 * Sampul artikel beserta alt text-nya.
 *
 * Keduanya opsional walaupun skema di Studio menandainya `required()`. Alasannya
 * sama dengan yang sudah dipakai di lib/safe-href.ts dan lib/json-ld.ts:
 * pemegang SANITY_API_TOKEN menulis dokumen langsung ke dataset tanpa melewati
 * Studio sama sekali, jadi validasi di sana bukan gerbang. Dokumen tanpa sampul
 * dulu membuat `urlFor(undefined)` melempar, dan karena panggilan pertamanya ada
 * di generateMetadata, yang gagal bukan cuma gambarnya melainkan seluruh
 * halaman artikel. Dibuat opsional di sini supaya TypeScript yang memaksa tiap
 * tempat render menanganinya, bukan supaya ada `?.` yang ditaburkan belakangan.
 */
export type SanityArticleCover = Image & { alt?: string };

export type SanityArticleCard = {
  _id: string;
  slug: string;
  topic: string;
  title: string;
  excerpt: string;
  coverImage?: SanityArticleCover;
  /** Timestamp ISO — `_createdAt` dokumen Sanity. */
  publishedAt: string;
  featured: boolean;
};

/** Isian FAQ bisa setengah jadi kalau ditulis lewat API, jadi keduanya opsional. */
export type SanityArticleFaq = { _key: string; question?: string; answer?: string };

/** Field SEO opsional; yang kosong jatuh ke title/excerpt di generateMetadata. */
export type SanityArticleSeo = {
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  secondaryKeywords?: string[];
  ogTitle?: string;
  ogDescription?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  faq?: SanityArticleFaq[];
};

/** Artikel lengkap dengan badan tulisannya — hanya untuk halaman artikel. */
export type SanityArticle = SanityArticleCard & {
  content: PortableTextBlock[];
  /** Kosong (null dari GROQ) untuk artikel yang dibuat sebelum field ini ada. */
  seo?: SanityArticleSeo | null;
  /** `_updatedAt` dokumen Sanity, untuk dateModified di JSON-LD. */
  updatedAt: string;
};
