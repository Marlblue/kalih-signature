import type { Metadata } from "next";
import { headers } from "next/headers";
import { clampPage, clampQuery } from "@/lib/artikel-params";
import {
  PER_ARTICLE_QUERY,
  getClientIpFromHeaders,
  isRateLimited,
} from "@/lib/forms/rate-limit";
import ArtikelHeader from "@/components/ArtikelHeader";
import ArtikelSearch from "@/components/ArtikelSearch";
import ArtikelFeatured from "@/components/ArtikelFeatured";
import ArtikelGrid from "@/components/ArtikelGrid";
import ArtikelNewsletter from "@/components/ArtikelNewsletter";

/**
 * Sengaja tanpa `export const revalidate`. Halaman ini membaca `searchParams`,
 * jadi Next selalu me-render-nya per request (tabel rute `next build`
 * menandainya "Dynamic") — angka revalidate di sini pernah ada dan tidak
 * pernah berpengaruh apa pun selain memberi kesan halamannya di-cache.
 * Yang benar-benar di-cache adalah halaman artikelnya sendiri, di
 * app/artikel/[slug]/page.tsx.
 */

/**
 * Batas dan pembersih kedua parameternya ada di lib/artikel-params.ts, bukan di
 * berkas ini: keduanya gerbang atas masukan publik, dan berkas page.tsx tidak
 * bisa mengekspor apa pun di luar yang dikenali Next, jadi selama tinggal di
 * sini keduanya tidak bisa diuji sama sekali.
 */

const BASE_METADATA: Metadata = {
  title: "Artikel | Kalih Signature",
  alternates: { canonical: "/artikel" },
  description:
    "Inspirasi dan cerita dari Kalih Signature: kopi, keluarga, produktivitas, hingga tips merancang event di Tegal.",
};

type Props = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const query = clampQuery(q);

  if (!query) return BASE_METADATA;

  // Halaman hasil pencarian tidak perlu masuk indeks: isinya cuma potongan dari
  // /artikel, dan kalau dibiarkan mesin pencari bisa merayapi kata kunci tak
  // terbatas. Canonical-nya tetap menunjuk ke /artikel.
  return {
    ...BASE_METADATA,
    title: `Cari “${query}” | Artikel Kalih Signature`,
    robots: { index: false, follow: true },
  };
}

/**
 * Apakah permintaan dari IP ini masih dalam jatahnya.
 *
 * Yang digerbangi bukan "pencarian" melainkan tiap parameter yang membuat
 * query-nya berbeda dari yang dipakai semua pengunjung lain, yaitu kata kunci
 * dan nomor halaman. Keduanya sama-sama meleset dari cache CDN Sanity, jadi
 * menggerbangi salah satu saja berarti yang lain tinggal dipakai sebagai
 * gantinya: sebelumnya hanya "?q=" yang dihitung, dan "?page=" melewatinya
 * sepenuhnya sebanyak nilai yang diizinkan MAX_PAGE.
 *
 * Yang lewat jatah tidak ditolak, cuma kehilangan keduanya: halamannya tetap
 * terbuka dan tetap menampilkan halaman pertama daftar artikel. Menolak dengan
 * 429 akan menghukum pengunjung yang kebetulan berbagi satu alamat publik lewat
 * CGNAT operator seluler, banyak di Indonesia, untuk sesuatu yang bukan
 * pengiriman data, cuma membaca.
 *
 * Hanya dipanggil kalau memang ada yang perlu digerbangi: kunjungan biasa ke
 * /artikel tidak ikut menghabiskan jatah, karena halaman pertama tanpa
 * pencarian memakai query yang sama untuk semua orang dan dilayani cache CDN
 * Sanity.
 */
async function extraQueryAllowed(): Promise<boolean> {
  const ip = getClientIpFromHeaders(await headers());
  // Sama dengan sikap di lib/forms/handler.ts: tanpa header penunjuk IP, semua
  // pengunjung akan berbagi satu kunci dan halaman ini mati untuk semua orang.
  if (ip === null) return true;
  return !isRateLimited(`artikel:${ip}`, PER_ARTICLE_QUERY);
}

export default async function ArtikelPage({ searchParams }: Props) {
  const { page: pageParam, q } = await searchParams;
  const requestedPage = clampPage(pageParam);
  const requestedQuery = clampQuery(q);

  // Satu kunjungan membayar satu jatah, bukan dua. Yang dihitung permintaannya,
  // dan kata kunci bersama nomor halaman datang dalam permintaan yang sama.
  const allowed =
    requestedQuery !== "" || requestedPage > 1 ? await extraQueryAllowed() : true;
  const query = allowed ? requestedQuery : "";
  const page = allowed ? requestedPage : 1;

  return (
    <div className="pb-24">
      <ArtikelHeader />
      {/* -mt-8 mengambil balik sebagian pb-16 milik PageHeader: kolom
          pencarian ini bagian dari kepala halaman, bukan blok terpisah. */}
      <div className="px-gutter max-w-container-max mx-auto -mt-8 mb-12">
        <div className="max-w-xl">
          {/* Yang diketik pengunjung, bukan `query`: kalau jatahnya habis, kata
              kuncinya diabaikan grid tapi tidak dihapus dari kolomnya.
              Mengosongkan kolom terbaca seperti ketikannya hilang. */}
          <ArtikelSearch initialQuery={requestedQuery} />
        </div>
      </div>
      {/* Saat mencari, blok featured disembunyikan supaya yang tampil hanya
          artikel yang benar-benar cocok dengan kata kuncinya. */}
      {!query && <ArtikelFeatured />}
      <ArtikelGrid page={page} query={query} />
      <ArtikelNewsletter />
    </div>
  );
}
