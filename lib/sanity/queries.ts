import type { QueryParams } from "next-sanity";
import { cache } from "react";
import { sanityClient } from "./client";
import { toSearchPattern } from "./search-pattern";
import type { SanityArticle, SanityArticleCard } from "./types";

/**
 * Tag cache Next untuk semua data artikel. app/api/revalidate memanggil
 * revalidateTag dengan tag ini saat Sanity mengirim webhook publish, jadi
 * artikel yang baru terbit langsung tampil (termasuk lolos dari daftar slug
 * di halaman artikel, yang sebelumnya bisa 404 beberapa menit). `revalidate`
 * 60 detik di tiap halaman tetap ada sebagai cadangan kalau webhook gagal.
 */
export const ARTICLE_TAG = "article";

function fetchArticles<T>(query: string, params: QueryParams = {}): Promise<T> {
  return sanityClient.fetch<T>(query, params, { next: { tags: [ARTICLE_TAG] } });
}

/**
 * Daftar slug dibaca langsung dari API, bukan CDN Sanity. CDN bisa masih memberi daftar lama
 * beberapa saat sesudah publish; kalau itu yang terbaca tepat sesudah webhook membuang cache,
 * daftar lamanya tersimpan lagi dan artikel baru 404 beberapa menit (28 Des 2026).
 * Query-nya tanpa parameter dan tetap disimpan cache Next, jadi slug karangan tidak menambah
 * permintaan ke API.
 */
const directClient = sanityClient.withConfig({ useCdn: false });

/**
 * Tanggal terbit: `publishedAt` kalau editor mengisinya sendiri di Studio,
 * kalau tidak jatuh ke `_createdAt`. Dipakai di projection sekaligus di
 * `order(...)` supaya urutan daftar mengikuti tanggal yang sama dengan yang
 * tampil di kartu — bukan tanggal dokumennya dibuat.
 */
const PUBLISHED_AT = `coalesce(publishedAt, _createdAt)`;
const ORDER_BY_PUBLISHED = `| order(${PUBLISHED_AT} desc)`;

/**
 * Field kartu artikel, sengaja tanpa `content`: grid, "Artikel Lainnya", dan homepage cuma
 * menampilkan judul dan excerpt, dan /artikel dinamis sehingga menariknya di tiap kunjungan.
 */
const ARTICLE_CARD_FIELDS = `
  _id,
  "slug": slug.current,
  topic,
  title,
  excerpt,
  coverImage,
  "publishedAt": ${PUBLISHED_AT},
  "featured": featured == true
`;

const ARTICLE_CARD_PROJECTION = `{${ARTICLE_CARD_FIELDS}}`;

/**
 * Kartu + badan tulisannya. Hanya halaman artikel yang butuh sebanyak ini.
 * Disusun dari potongan string di sisi JS, bukan lewat spread GROQ (`{...}`),
 * supaya bentuk query yang dikirim tetap terbaca apa adanya.
 */
const ARTICLE_PROJECTION = `{${ARTICLE_CARD_FIELDS}, content, seo, "updatedAt": _updatedAt}`;

/**
 * `_id` artikel yang tampil di blok featured /artikel, ditulis sekali supaya getFeaturedArticle
 * dan grid (yang mengecualikannya) tidak bisa menunjuk artikel berbeda. Menyaring
 * `featured != true` saja meleset: tanpa artikel bertanda, artikel terbaru muncul dua kali;
 * dengan dua yang bertanda, satu hilang dari daftar.
 *
 * Subquery di GROQ, bukan parameter dari React, supaya jumlah dan isi halaman tetap bisa
 * diambil berbarengan.
 */
const FEATURED_ID = `coalesce(
  *[_type == "article" && featured == true] ${ORDER_BY_PUBLISHED} [0]._id,
  *[_type == "article"] ${ORDER_BY_PUBLISHED} [0]._id
)`;

/**
 * Pencarian artikel. Penyusunan polanya ada di ./search-pattern, dipisah ke
 * sana supaya bisa diuji tanpa ikut memuat client Sanity.
 */
const SEARCH_FILTER = `(title match $q || excerpt match $q || topic match $q)`;

/**
 * Tiap query dibungkus `cache()` React: getArticleBySlug dipanggil dua kali per render
 * (generateMetadata dan halaman), dan client Sanity tidak menyatukan permintaan yang sama
 * sendiri. Cache-nya sebatas satu request, jadi tidak menahan artikel yang baru terbit.
 */
/** Jumlah artikel di grid /artikel saat tidak sedang mencari. */
export const getGridArticlesCount = cache(async function (): Promise<number> {
  return fetchArticles<number>(`count(*[_type == "article" && _id != ${FEATURED_ID}])`);
});

export const getArticlesCount = cache(async function (query?: string): Promise<number> {
  const pattern = query ? toSearchPattern(query) : "";
  if (!pattern) return getGridArticlesCount();

  return fetchArticles<number>(`count(*[_type == "article" && ${SEARCH_FILTER}])`, { q: pattern });
});

export const getGridArticlesPage = cache(async function (
  page: number,
  pageSize: number
): Promise<SanityArticleCard[]> {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return fetchArticles<SanityArticleCard[]>(
    `*[_type == "article" && _id != ${FEATURED_ID}] ${ORDER_BY_PUBLISHED} [$start...$end] ${ARTICLE_CARD_PROJECTION}`,
    { start, end }
  );
});

/** Satu halaman grid /artikel, dengan atau tanpa kata kunci pencarian. */
export const getArticlesPage = cache(async function (
  page: number,
  pageSize: number,
  query?: string
): Promise<SanityArticleCard[]> {
  const pattern = query ? toSearchPattern(query) : "";
  if (!pattern) return getGridArticlesPage(page, pageSize);

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return fetchArticles<SanityArticleCard[]>(
    `*[_type == "article" && ${SEARCH_FILTER}] ${ORDER_BY_PUBLISHED} [$start...$end] ${ARTICLE_CARD_PROJECTION}`,
    { q: pattern, start, end }
  );
});

/**
 * Artikel yang tampil besar di atas /artikel: yang ditandai featured, atau terbaru kalau tidak
 * ada. Diambil lewat FEATURED_ID dalam satu query, sama dengan ekspresi yang dipakai grid.
 */
export const getFeaturedArticle = cache(async function (): Promise<SanityArticleCard | null> {
  return fetchArticles<SanityArticleCard | null>(
    `*[_type == "article" && _id == ${FEATURED_ID}] [0] ${ARTICLE_CARD_PROJECTION}`
  );
});

export const getArticleBySlug = cache(async function (
  slug: string
): Promise<SanityArticle | null> {
  // Lewat directClient dengan alasan yang sama seperti daftar slug: CDN yang belum tahu artikel
  // barunya membalas null, dan itu juga berakhir sebagai 404. Pemanggilnya memeriksa slug ke
  // getAllArticleSlugs dulu, jadi slug karangan tidak sampai ke sini.
  return directClient.fetch<SanityArticle | null>(
    `*[_type == "article" && slug.current == $slug][0] ${ARTICLE_PROJECTION}`,
    { slug },
    { next: { tags: [ARTICLE_TAG] } }
  );
});

export const getOtherArticles = cache(async function (
  excludeSlug: string,
  limit: number
): Promise<SanityArticleCard[]> {
  return fetchArticles<SanityArticleCard[]>(
    `*[_type == "article" && slug.current != $excludeSlug] ${ORDER_BY_PUBLISHED} [0...$limit] ${ARTICLE_CARD_PROJECTION}`,
    { excludeSlug, limit }
  );
});

export const getLatestArticles = cache(async function (
  limit: number
): Promise<SanityArticleCard[]> {
  return fetchArticles<SanityArticleCard[]>(
    `*[_type == "article"] ${ORDER_BY_PUBLISHED} [0...$limit] ${ARTICLE_CARD_PROJECTION}`,
    { limit }
  );
});

export const getAllArticleSlugs = cache(async function (): Promise<string[]> {
  return directClient.fetch<string[]>(
    `*[_type == "article" && defined(slug.current)].slug.current`,
    {},
    { next: { tags: [ARTICLE_TAG], revalidate: 60 } }
  );
});

/**
 * Slug + tanggal revisi terakhir untuk app/sitemap.ts. `_updatedAt` diisi
 * Sanity sendiri tiap dokumen dipublish, jadi lastmod di sitemap memang
 * mengikuti perubahan isi artikel — bukan tanggal build.
 */
export const getArticleSitemapEntries = cache(async function (): Promise<
  { slug: string; updatedAt: string }[]
> {
  return fetchArticles<{ slug: string; updatedAt: string }[]>(
    `*[_type == "article" && defined(slug.current)]{ "slug": slug.current, "updatedAt": _updatedAt }`
  );
});
