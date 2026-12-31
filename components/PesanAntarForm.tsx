"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import WhatsAppFollowUp from "@/components/ui/WhatsAppFollowUp";
import { BOXED_INPUT, BOXED_LABEL, FIELD_ERROR } from "@/components/ui/formStyles";
import { useWhatsAppForm } from "@/lib/forms/useWhatsAppForm";
import {
  CATATAN_MAKS,
  JUMLAH_MAKS,
  NAMA_MENU_MAKS,
  PESANAN_MAKS,
  SARAN_MENU,
  panjangTerkirim,
  rapikan,
  susunPesanan,
  type ItemPesanan,
} from "@/lib/pesan-antar";

const SEMUA_SARAN = SARAN_MENU.flatMap((kategori) => kategori.menu);
const JUDUL = "font-display text-xl font-bold tracking-tight text-primary";
const FOKUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const TOMBOL_JUMLAH = `flex h-11 w-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10 disabled:opacity-40 ${FOKUS}`;

/** Daftar penuhnya mendorong isian alamat dua layar ke bawah di HP; sisanya sekali tekan. */
const SARAN_AWAL = 6;

const ID_CARI = "antar-cari";

/** Pesan sendiri, karena bawaan browser memakai bahasa HP-nya, yang belum tentu Indonesia. */
const PESAN_GALAT: Record<string, string> = {
  "antar-nama": "Isi nama penerima, minimal 3 huruf.",
  "antar-telepon": "Isi nomor WhatsApp yang aktif, contoh: 812xxxxxxxx.",
  "antar-alamat": "Isi alamat lengkap, minimal 10 huruf.",
};

const samaNama = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Batas panjangnya sama dengan aturan "pesan-antar" di app/api/pesan/route.ts. */
export default function PesanAntarForm() {
  const [items, setItems] = useState<ItemPesanan[]>([]);
  const [kategori, setKategori] = useState(SARAN_MENU[0]);
  const [semua, setSemua] = useState(false);
  const [cari, setCari] = useState("");
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [kabar, setKabar] = useState("");
  const cariRef = useRef<HTMLInputElement>(null);
  const judulPesananRef = useRef<HTMLHeadingElement>(null);
  const hasilRef = useRef<HTMLDivElement>(null);

  const pesanan = susunPesanan(items, catatan);
  const totalItem = items.reduce((jumlah, item) => jumlah + item.jumlah, 0);
  const ketikan = rapikan(cari);

  const { status, waUrl, popupBlocked, handleSubmit } = useWhatsAppForm(
    "pesan-antar",
    "pesan-antar",
    (formData) => [
      "Halo Kalih Signature, saya mau pesan antar.",
      "",
      `*Nama:* ${formData.get("name")}`,
      `*No. WhatsApp:* ${formData.get("phone")}`,
      `*Alamat:* ${rapikan(String(formData.get("address")))}`,
      "",
      `*Pesanan (${totalItem} item):*`,
      pesanan,
    ]
  );

  // Dititipkan ke validasi bawaan isian pencarian supaya urutan galatnya satu jalur dengan
  // isian lain. Ketikan yang belum ditambahkan ikut ditahan: pengunjungnya mengira sudah
  // memesan, padahal teks itu tidak ikut terkirim.
  useEffect(() => {
    let pesan = "";
    if (ketikan) pesan = `"${ketikan}" belum masuk pesanan. Tekan Tambah, atau kosongkan isian ini.`;
    else if (items.length === 0) pesan = "Pilih minimal satu menu, atau ketik namanya.";
    else if (panjangTerkirim(pesanan) > PESANAN_MAKS)
      pesan = "Pesanannya terlalu panjang untuk satu kiriman. Kurangi beberapa menu atau pendekkan catatan.";
    cariRef.current?.setCustomValidity(pesan);
  }, [ketikan, items, pesanan]);

  // Form yang panjang tiba-tiba diganti satu kalimat, jadi tanpa ini pengunjung (dan pembaca
  // layar) tertinggal di bagian halaman yang tidak ada hubungannya.
  useEffect(() => {
    if (status === "idle") return;
    hasilRef.current?.focus({ preventScroll: true });
    hasilRef.current?.scrollIntoView({ block: "center" });
  }, [status]);

  const hapusGalat = (id: string) =>
    setGalat((lama) => {
      if (!lama[id]) return lama;
      const baru = { ...lama };
      delete baru[id];
      return baru;
    });

  const ubahJumlah = (nama: string, selisih: number) => {
    const ada = items.find((item) => samaNama(item.nama, nama));
    const jumlah = Math.min(JUMLAH_MAKS, (ada?.jumlah ?? 0) + selisih);
    if (!ada) setItems([...items, { nama, jumlah }]);
    else if (jumlah > 0) setItems(items.map((item) => (item === ada ? { ...item, jumlah } : item)));
    else {
      setItems(items.filter((item) => item !== ada));
      // Tombol yang barusan ditekan ikut hilang bersama barisnya.
      judulPesananRef.current?.focus({ preventScroll: true });
    }
    setKabar(jumlah > 0 ? `${ada?.nama ?? nama}, ${jumlah} di pesanan` : `${nama} dihapus dari pesanan`);
    hapusGalat(ID_CARI);
  };

  const tambah = (nama: string) => {
    ubahJumlah(nama, 1);
    if (!cari) return;
    setCari("");
    cariRef.current?.focus({ preventScroll: true });
  };

  const tambahKetikan = () => {
    if (ketikan) tambah(SEMUA_SARAN.find((nama) => samaNama(nama, ketikan)) ?? ketikan);
  };

  const tekanEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    // Enter di isian teks bawaannya mengirim form.
    event.preventDefault();
    tambahKetikan();
  };

  // Gelembung bawaan browser hilang sendiri dan menutupi isian di bawahnya, jadi diganti teks
  // di bawah isian. Yang ikut mati bersamanya adalah pemindahan fokus, maka dikerjakan di sini.
  const tandaiGalat = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isian = event.target as HTMLInputElement | HTMLTextAreaElement;
    setGalat((lama) => ({ ...lama, [isian.id]: PESAN_GALAT[isian.id] ?? isian.validationMessage }));
    if (event.currentTarget.querySelector("input:invalid, textarea:invalid") === isian) isian.focus();
  };

  if (status !== "idle") {
    return (
      <div ref={hasilRef} tabIndex={-1} role="status" className="outline-none">
        {status === "loading" ? (
          <p className="py-10 text-center text-secondary">Menyimpan pesanan Anda…</p>
        ) : (
          <WhatsAppFollowUp
            saved={status === "saved"}
            waUrl={waUrl}
            popupBlocked={popupBlocked}
            savedMessage="Pesanan Anda sudah kami catat."
          />
        )}
      </div>
    );
  }

  const saran = ketikan
    ? SEMUA_SARAN.filter((nama) => nama.toLowerCase().includes(ketikan.toLowerCase()))
    : kategori.menu.slice(0, semua ? undefined : SARAN_AWAL);

  return (
    <form
      onSubmit={handleSubmit}
      onInvalidCapture={tandaiGalat}
      onChange={(event) => hapusGalat((event.target as HTMLElement).id)}
    >
      <HoneypotField />
      <input type="hidden" name="order" value={pesanan} />
      <p role="status" className="sr-only">
        {kabar}
      </p>

      <div className="flex items-baseline justify-between gap-3">
        <h3 className={JUDUL}>Mau pesan apa?</h3>
        <a
          href="/menu"
          target="_blank"
          className={`-my-3 shrink-0 py-3 text-sm font-bold text-primary underline underline-offset-4 ${FOKUS}`}
        >
          Lihat harga<span className="sr-only"> di buku menu (tab baru)</span>
        </a>
      </div>

      <div className="mt-3">
        <label htmlFor={ID_CARI} className={BOXED_LABEL}>
          Cari atau ketik nama menu
        </label>
        <div className="flex gap-2">
          <input
            ref={cariRef}
            id={ID_CARI}
            type="text"
            value={cari}
            onChange={(event) => setCari(event.target.value)}
            onKeyDown={tekanEnter}
            maxLength={NAMA_MENU_MAKS}
            enterKeyHint="done"
            autoComplete="off"
            placeholder="Misalnya Thai Tea"
            aria-invalid={galat[ID_CARI] ? true : undefined}
            aria-describedby={galat[ID_CARI] ? `${ID_CARI}-galat` : undefined}
            className={`${BOXED_INPUT} min-w-0 scroll-mt-32`}
          />
          {ketikan && (
            <button
              type="button"
              onClick={tambahKetikan}
              className={`min-h-12 shrink-0 rounded-xl bg-primary px-4 font-bold text-on-primary ${FOKUS}`}
            >
              Tambah
            </button>
          )}
        </div>
        {galat[ID_CARI] && (
          <p id={`${ID_CARI}-galat`} className={FIELD_ERROR}>
            {galat[ID_CARI]}
          </p>
        )}
      </div>

      {!ketikan && (
        <div role="group" aria-label="Kategori menu" className="mt-4 grid grid-cols-3 gap-2">
          {SARAN_MENU.map((pilihan) => {
            const aktif = pilihan === kategori;
            return (
              <button
                key={pilihan.nama}
                type="button"
                aria-pressed={aktif}
                onClick={() => setKategori(pilihan)}
                className={`overflow-hidden rounded-xl border text-sm font-bold transition-colors ${FOKUS} ${
                  aktif
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant bg-white text-primary hover:border-primary"
                }`}
              >
                <span className="relative block h-16 sm:h-24">
                  <Image src={pilihan.foto} alt="" fill sizes="176px" className="object-cover" />
                </span>
                <span className="block py-2.5">{pilihan.nama}</span>
              </button>
            );
          })}
        </div>
      )}

      {saran.length > 0 ? (
        // Lebar minimumnya pas untuk dua kolom di 360px; di 320px jadi satu kolom, karena dua
        // kolom di sana memenggal nama menu di tengah kata.
        <ul
          className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(7.75rem,1fr))] gap-2 sm:grid-cols-3"
          aria-label={ketikan ? "Menu yang cocok" : `Saran ${kategori.nama}`}
        >
          {saran.map((nama) => {
            const jumlah = items.find((item) => samaNama(item.nama, nama))?.jumlah ?? 0;
            return (
              <li key={nama}>
                <button
                  type="button"
                  onClick={() => tambah(nama)}
                  disabled={jumlah >= JUMLAH_MAKS}
                  aria-label={jumlah ? `Tambah ${nama}, sudah ${jumlah} di pesanan` : `Tambah ${nama}`}
                  className={`flex h-full min-h-12 w-full items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-sm font-medium leading-tight transition-colors ${FOKUS} ${
                    jumlah
                      ? "border-primary bg-primary text-on-primary"
                      : "border-secondary/40 bg-white text-on-surface hover:border-primary"
                  }`}
                >
                  {jumlah ? (
                    <span className="shrink-0 font-bold tabular-nums">{jumlah}x</span>
                  ) : (
                    <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-[20px] text-primary">
                      add
                    </span>
                  )}
                  <span className="min-w-0 break-words">{nama}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-secondary">
          Tidak ada di daftar singkat ini. Kalau ada di buku menu, tekan Tambah untuk memesannya.
        </p>
      )}

      {!ketikan && kategori.menu.length > SARAN_AWAL && (
        <button
          type="button"
          aria-expanded={semua}
          onClick={() => setSemua(!semua)}
          className={`mt-1 min-h-11 text-sm font-bold text-primary underline underline-offset-4 ${FOKUS}`}
        >
          {semua ? "Tampilkan lebih sedikit" : `Tampilkan ${kategori.menu.length - SARAN_AWAL} ${kategori.nama.toLowerCase()} lagi`}
        </button>
      )}

      <div className="mt-4 rounded-xl border border-outline-variant bg-white p-4">
        <h3 ref={judulPesananRef} tabIndex={-1} className={`${JUDUL} outline-none`}>
          Pesanan Anda
          {totalItem > 0 && <span className="font-body text-sm font-medium text-secondary"> ({totalItem} item)</span>}
        </h3>
        {items.length === 0 ? (
          <p className="mt-1 text-sm text-secondary">Masih kosong. Tekan menu di atas untuk menambahkannya.</p>
        ) : (
          <ul className="mt-2 divide-y divide-outline-variant">
            {items.map((item) => (
              <li key={item.nama} className="flex items-center gap-2 py-1.5">
                <span className="min-w-0 grow break-words font-medium">{item.nama}</span>
                <span className="-mr-2 flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => ubahJumlah(item.nama, -1)}
                    aria-label={item.jumlah === 1 ? `Hapus ${item.nama}` : `Kurangi satu ${item.nama}`}
                    className={TOMBOL_JUMLAH}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined">
                      {item.jumlah === 1 ? "close" : "remove"}
                    </span>
                  </button>
                  <span className="w-6 text-center font-bold tabular-nums">{item.jumlah}</span>
                  <button
                    type="button"
                    onClick={() => ubahJumlah(item.nama, 1)}
                    disabled={item.jumlah >= JUMLAH_MAKS}
                    aria-label={`Tambah satu ${item.nama}`}
                    className={TOMBOL_JUMLAH}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined">
                      add
                    </span>
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 && (
          <div className="mt-3">
            <label htmlFor="antar-catatan" className={BOXED_LABEL}>
              Catatan <span className="font-normal text-secondary">(boleh kosong)</span>
            </label>
            <input
              id="antar-catatan"
              type="text"
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              maxLength={CATATAN_MAKS}
              placeholder="Es sedikit, tidak pedas"
              className={BOXED_INPUT}
            />
          </div>
        )}
      </div>

      <h3 className={`${JUDUL} mt-8`}>Diantar ke mana?</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <NameField
          boxed
          id="antar-nama"
          name="name"
          label="Nama Penerima"
          placeholder="Nama lengkap"
          autoComplete="name"
          error={galat["antar-nama"]}
        />
        <PhoneField boxed id="antar-telepon" label="Nomor WhatsApp" error={galat["antar-telepon"]} />
        <div className="sm:col-span-2">
          <label htmlFor="antar-alamat" className={BOXED_LABEL}>
            Alamat Antar
          </label>
          <textarea
            required
            id="antar-alamat"
            name="address"
            rows={2}
            minLength={10}
            maxLength={300}
            autoComplete="street-address"
            placeholder="Jalan, nomor rumah, dan patokan"
            aria-invalid={galat["antar-alamat"] ? true : undefined}
            aria-describedby={galat["antar-alamat"] ? "antar-alamat-galat" : undefined}
            className={BOXED_INPUT}
          />
          {galat["antar-alamat"] && (
            <p id="antar-alamat-galat" className={FIELD_ERROR}>
              {galat["antar-alamat"]}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        className={`mt-6 min-h-14 w-full rounded-xl bg-primary px-4 py-3 font-bold text-on-primary transition-transform active:scale-[0.99] ${FOKUS}`}
      >
        Kirim Pesanan via WhatsApp
      </button>
      <p className="mt-3 text-sm text-secondary">
        Pesanan diproses setelah admin mengonfirmasi total, ongkir, dan waktu antarnya.
      </p>
    </form>
  );
}
