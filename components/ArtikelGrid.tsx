import Link from "next/link";
import { getArticlesCount, getArticlesPage } from "@/lib/sanity/queries";
import ArticleCover from "@/components/ui/ArticleCover";
import ArticleDate from "@/components/ui/ArticleDate";

const PAGE_SIZE = 8;

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  const delta = 1;
  const pages: Array<number | "ellipsis"> = [];

  for (let i = 1; i <= total; i++) {
    const isEdge = i === 1 || i === total;
    const isNearCurrent = i >= current - delta && i <= current + delta;
    if (isEdge || isNearCurrent) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "ellipsis") {
      pages.push("ellipsis");
    }
  }

  return pages;
}

type Props = {
  page?: number;
  query?: string;
};

export default async function ArtikelGrid({ page = 1, query }: Props) {
  const searchTerm = query?.trim() ?? "";

  // Keduanya ditembak berbarengan. Versi sebelumnya menunggu jumlahnya selesai
  // dulu baru mengambil isi halamannya, padahal keduanya tidak saling
  // membutuhkan — itu satu perjalanan bolak-balik ke Sanity yang terbuang di
  // setiap tampilan /artikel, dan halaman ini di-render ulang tiap request.
  //
  // Nomor halaman baru bisa dijepit ke rentang yang sah setelah totalnya
  // diketahui, jadi permintaannya dikirim dengan angka yang sudah dibatasi
  // bawahnya; koreksi ke atas dilakukan di bawah.
  const requestedPage = Math.max(1, page);
  const [totalCount, requestedArticles] = await Promise.all([
    getArticlesCount(searchTerm),
    getArticlesPage(requestedPage, PAGE_SIZE, searchTerm),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  // Hanya kalau pengunjung meminta halaman di luar rentang (mis. /artikel?page=99)
  // isinya perlu diambil ulang — kasus yang jarang, jadi tidak apa-apa lambat.
  const gridArticles =
    currentPage === requestedPage
      ? requestedArticles
      : await getArticlesPage(currentPage, PAGE_SIZE, searchTerm);

  // Kata kunci ikut dibawa antar halaman, kalau tidak hasil pencarian hilang
  // begitu pengunjung menekan halaman 2.
  const pageHref = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (searchTerm) params.set("q", searchTerm);
    if (pageNumber > 1) params.set("page", String(pageNumber));
    const queryString = params.toString();
    return `/artikel${queryString ? `?${queryString}` : ""}#artikel-grid`;
  };

  return (
    <section data-reveal id="artikel-grid" className="px-gutter max-w-container-max mx-auto scroll-mt-28">
      {searchTerm && (
        <p aria-live="polite" className="text-secondary mb-8">
          {totalCount === 0 ? (
            <>
              Tidak ada artikel untuk <span className="font-bold text-on-surface">“{searchTerm}”</span>.
            </>
          ) : (
            <>
              <span className="font-bold text-on-surface">{totalCount} artikel</span> untuk{" "}
              <span className="font-bold text-on-surface">“{searchTerm}”</span>
            </>
          )}
        </p>
      )}

      {totalCount === 0 ? (
        <div className="py-12 text-center">
          <p className="text-secondary mb-6">
            Coba kata kunci lain, atau lihat semua artikel yang ada.
          </p>
          <Link
            href="/artikel"
            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-primary"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
              arrow_back
            </span>
            Lihat Semua Artikel
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {gridArticles.map((article, index) => (
            <article key={article.slug} className="group h-full flex flex-col">
              <Link href={`/artikel/${article.slug}`} className="relative aspect-square rounded-xl overflow-hidden mb-4 block bg-surface">
                <ArticleCover
                  cover={article.coverImage}
                  width={600}
                  height={600}
                  // Hanya saat mencari. Di tampilan biasa, blok featured berada
                  // di atas grid dan gambar besarnya itulah LCP halaman ini —
                  // kartu pertama grid ada di bawah lipatan, jadi mem-preload-nya
                  // hanya membuat dua gambar berebut bandwidth dan justru
                  // memperlambat yang benar-benar dilihat lebih dulu. Saat
                  // mencari, blok featured disembunyikan dan kartu inilah yang
                  // tampil paling atas, jadi di sana preload-nya tepat sasaran.
                  priority={index === 0 && searchTerm !== ""}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </Link>
              <span className="text-xs font-bold uppercase tracking-widest text-primary block mb-2 line-clamp-2 min-h-[2rem]">
                {article.topic}
              </span>
              <h3 className="font-bold text-lg leading-snug mb-2 line-clamp-2 min-h-[3.1rem] group-hover:text-primary transition-colors">
                <Link href={`/artikel/${article.slug}`}>{article.title}</Link>
              </h3>
              <ArticleDate date={article.publishedAt} className="mb-2" />
              <p className="text-sm text-secondary leading-relaxed mb-3 line-clamp-2 flex-1">{article.excerpt}</p>
              <Link
                href={`/artikel/${article.slug}`}
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-primary mt-auto"
              >
                Baca Selengkapnya
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Halaman artikel" className="flex items-center justify-center gap-2 mt-16">
          <Link
            href={pageHref(currentPage - 1)}
            aria-disabled={currentPage <= 1}
            tabIndex={currentPage <= 1 ? -1 : undefined}
            className={`w-9 h-9 flex items-center justify-center rounded-full text-secondary transition-colors ${
              currentPage <= 1 ? "opacity-30 pointer-events-none" : "hover:bg-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          </Link>

          {getPageNumbers(currentPage, totalPages).map((pageNumber, index) =>
            pageNumber === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="w-9 h-9 flex items-center justify-center text-secondary">
                …
              </span>
            ) : (
              <Link
                key={pageNumber}
                href={pageHref(pageNumber)}
                aria-current={pageNumber === currentPage ? "page" : undefined}
                className={`w-9 h-9 flex items-center justify-center rounded-full text-sm font-bold transition-colors ${
                  pageNumber === currentPage
                    ? "bg-primary text-white"
                    : "text-secondary hover:bg-surface"
                }`}
              >
                {pageNumber}
              </Link>
            )
          )}

          <Link
            href={pageHref(currentPage + 1)}
            aria-disabled={currentPage >= totalPages}
            tabIndex={currentPage >= totalPages ? -1 : undefined}
            className={`w-9 h-9 flex items-center justify-center rounded-full text-secondary transition-colors ${
              currentPage >= totalPages ? "opacity-30 pointer-events-none" : "hover:bg-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </nav>
      )}
    </section>
  );
}
