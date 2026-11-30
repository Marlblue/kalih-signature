"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MAX_QUERY_LENGTH } from "@/lib/artikel-params";
import { JEDA_KETIK_MS, catatKiriman, terimaUrl } from "@/lib/pencarian-artikel";

type Props = {
  /** Kata kunci dari URL — jadi hasil pencarian tetap utuh saat tautannya dibagikan atau di-refresh. */
  initialQuery?: string;
};

/**
 * Kolom pencarian artikel. Penyaringannya di server lewat `?q=`, karena daftarnya dipaginasi:
 * menyaring di browser cuma mencari di delapan artikel yang sedang tampil. Dibungkus <form>
 * supaya tetap jalan tanpa JavaScript (Enter mengirim ke /artikel?q=…).
 */
export default function ArtikelSearch({ initialQuery = "" }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [tertunda, setTertunda] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // Kolom mengikuti URL hanya untuk navigasi dari luar (Back, tautan "/artikel" di hasil
  // kosong), bukan untuk hasil pencarian kolom ini sendiri, yang bisa tiba saat pengunjung
  // sudah mengetik lebih jauh. Lihat lib/pencarian-artikel.ts.
  const [queryTerpasang, setQueryTerpasang] = useState(initialQuery);
  if (initialQuery !== queryTerpasang) {
    setQueryTerpasang(initialQuery);
    const hasil = terimaUrl(tertunda, initialQuery);
    setTertunda(hasil.tertunda);
    if (hasil.ikuti) setValue(initialQuery);
  }

  function pushQuery(query: string) {
    const trimmed = query.trim();
    if (trimmed === initialQuery.trim()) return;
    setTertunda((t) => catatKiriman(t, trimmed));
    // replace, bukan push: tiap jeda ketik tidak boleh menambah entri riwayat, supaya Back
    // langsung kembali ke halaman sebelumnya.
    startTransition(() => {
      router.replace(trimmed ? `/artikel?q=${encodeURIComponent(trimmed)}` : "/artikel", { scroll: false });
    });
  }

  function clear() {
    setValue("");
    pushQuery("");
    inputRef.current?.focus();
  }

  // Jeda ketik cuma diulang oleh ketikan; Effect Event membaca nilai terbaru tanpa
  // menjadikannya pemicu, supaya perpindahan URL tidak memasang ulang timer.
  const pushSetelahJeda = useEffectEvent((query: string) => pushQuery(query));

  useEffect(() => {
    const timer = setTimeout(() => pushSetelahJeda(value), JEDA_KETIK_MS);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <form
      action="/artikel"
      method="get"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        pushQuery(value);
      }}
      className="relative"
    >
      <label htmlFor="artikel-search" className="sr-only">
        Cari artikel
      </label>
      {/* Ikon kiri berganti jadi indikator memuat selama hasil pencarian diambil. */}
      {isPending ? (
        <span
          aria-hidden="true"
          className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-black/10 border-t-primary animate-spin pointer-events-none"
        />
      ) : (
        <span
          aria-hidden="true"
          className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-secondary pointer-events-none"
        >
          search
        </span>
      )}
      <input
        id="artikel-search"
        ref={inputRef}
        type="search"
        name="q"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            clear();
          }
        }}
        // Angka yang sama dengan yang memotong kata kunci di server, supaya batasnya terlihat
        // saat mengetik, bukan terasa sebagai ketikan yang diam-diam diabaikan.
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Cari artikel, topik, atau kata kunci…"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        className="w-full rounded-full border border-black/10 bg-white pl-12 pr-12 py-3.5 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all outline-none placeholder:text-secondary/60 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-secondary hover:bg-surface transition-colors"
          aria-label="Hapus pencarian"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
            close
          </span>
        </button>
      )}
    </form>
  );
}
