"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import FormError from "@/components/ui/FormError";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import SelectField from "@/components/ui/SelectField";
import { UNDERLINE_INPUT, UNDERLINE_LABEL } from "@/components/ui/formStyles";
import { OTHER_OPTION as OTHER } from "@/lib/forms/options";
import { thankYouPath } from "@/lib/forms/thank-you";
import { useApiForm } from "@/lib/forms/useApiForm";
// Kedua daftar kelompok checkbox tinggal di lib/, bukan di berkas ini: batas
// panjang di app/api/vendor/route.ts diturunkan dari isinya, dan tesnya membaca
// daftar yang sama. Lihat alasan lengkapnya di berkas itu.
import {
  EVENT_TYPES,
  OTHER_MAX_LENGTH,
  OTHER_MIN_LENGTH,
  VENDOR_TYPES,
} from "@/lib/forms/vendor-options";

const DOMICILES = ["Kota Tegal", "Kabupaten Tegal", "Brebes", "Pemalang", OTHER];

const EXPERIENCES = ["< 1 tahun", "1-3 tahun", "3-5 tahun", "> 5 tahun"];

const COLLAB_TYPES = [
  "Venue partnership",
  "Referral client",
  "Paket event bersama",
  "Promosi/campaign bersama",
  "Open untuk didiskusikan",
];

const SUBMIT_ENDPOINT = "/api/vendor";
const FALLBACK_ERROR = "Gagal mengirim form. Silakan coba lagi.";

/**
 * Menggabungkan centangan jadi satu nilai, dengan "Lainnya" ditukar isian
 * bebasnya.
 *
 * Checkbox bernama sama menghasilkan satu entri FormData per centangan,
 * sedangkan validateFields di server hanya membaca entri pertama: tanpa
 * penggabungan ini yang sampai ke Sheet cuma pilihan teratas. `formData.set()`
 * di prepare membuang seluruh entri lama dan menggantinya dengan yang satu ini.
 */
function joinSelection(selected: string[], otherValue: string): string {
  return selected
    .map((option) => (option === OTHER ? otherValue.trim() : option))
    .filter(Boolean)
    .join(", ");
}

type CheckboxGroupProps = {
  legend: string;
  name: string;
  options: string[];
  selected: string[];
  onToggle: (option: string) => void;
  /** Isian bebas yang muncul saat "Lainnya" dicentang. */
  otherName: string;
  /** Ditampilkan setelah tombol kirim ditekan sementara belum ada yang dicentang. */
  invalid: boolean;
};

/**
 * Sekelompok checkbox dengan pesan galatnya sendiri.
 *
 * Atribut `required` tidak bisa dipakai di sini: pada checkbox, atribut itu
 * mewajibkan kotak itu sendiri dicentang, bukan salah satu dari sekelompoknya.
 * Jadi kewajiban "pilih minimal satu" diperiksa sendiri di handler submit di
 * bawah, dan hasilnya ditandai lewat prop `invalid`.
 */
function CheckboxGroup({
  legend,
  name,
  options,
  selected,
  onToggle,
  otherName,
  invalid,
}: CheckboxGroupProps) {
  const errorId = `${name}-error`;

  return (
    <fieldset>
      <legend className={UNDERLINE_LABEL}>{legend}</legend>
      <p className="text-xs text-secondary/80 -mt-1 mb-3">Bisa pilih lebih dari satu.</p>
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3"
        aria-describedby={invalid ? errorId : undefined}
      >
        {options.map((option) => (
          <label
            key={option}
            className="flex items-start gap-3 text-sm text-on-surface/80 cursor-pointer"
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              checked={selected.includes(option)}
              onChange={() => onToggle(option)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-outline-variant text-primary focus:ring-primary/30"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      {selected.includes(OTHER) && (
        <input
          required
          name={otherName}
          type="text"
          // Batas yang sama dengan yang dipakai menghitung maxLength kelompok
          // ini di app/api/vendor/route.ts. Diketik ulang di sini, hitungan itu
          // meleset tanpa ada yang gagal.
          minLength={OTHER_MIN_LENGTH}
          maxLength={OTHER_MAX_LENGTH}
          // Isian ini muncul dan hilang mengikuti centangan "Lainnya", jadi
          // label tetap di atasnya akan menggantung saat kotaknya tidak
          // dicentang; namanya untuk pembaca layar diambil dari aria-label.
          aria-label={`${legend} lainnya`}
          placeholder={`Sebutkan ${legend.toLowerCase()} lainnya`}
          className={`${UNDERLINE_INPUT} mt-4`}
        />
      )}
      {invalid && (
        <p id={errorId} role="alert" className="text-sm text-red-600 mt-3">
          Pilih minimal satu.
        </p>
      )}
    </fieldset>
  );
}

export default function VendorForm() {
  const [vendorTypes, setVendorTypes] = useState<string[]>([]);
  const [eventTypes, setEventTypes] = useState<string[]>([]);
  // Pesan galat kelompok checkbox baru muncul setelah pendaftar mencoba
  // mengirim, bukan sejak formnya dibuka: dua kelompok yang sudah merah sebelum
  // disentuh terbaca seperti formulir yang rusak.
  const [attempted, setAttempted] = useState(false);

  const router = useRouter();

  // Lewat route handler sendiri, bukan langsung ke Apps Script: dari server
  // status responsnya bisa dibaca, jadi pindah ke halaman terima kasih hanya kalau
  // pendaftarannya memang tersimpan.
  const { status, errorMessage, isBusy, handleSubmit } = useApiForm(SUBMIT_ENDPOINT, {
    trackAs: "vendor",
    onSuccess: () => router.push(thankYouPath("vendor")),
    fallbackError: FALLBACK_ERROR,
    prepare: (formData) => {
      formData.set(
        "vendorType",
        joinSelection(vendorTypes, String(formData.get("vendorTypeOther") ?? ""))
      );
      formData.set(
        "eventTypes",
        joinSelection(eventTypes, String(formData.get("eventTypesOther") ?? ""))
      );
      // Isian bantunya tidak dikenali aturan mana pun di app/api/vendor, jadi
      // kalau tertinggal ia cuma diabaikan diam-diam sampai suatu saat ada
      // aturan bernama sama.
      formData.delete("vendorTypeOther");
      formData.delete("eventTypesOther");
    },
  });

  const vendorTypeMissing = attempted && vendorTypes.length === 0;
  const eventTypesMissing = attempted && eventTypes.length === 0;

  const toggle = (setSelected: (update: (prev: string[]) => string[]) => void) => (option: string) =>
    setSelected((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );

  return (
    <section id="daftar" data-reveal className="px-gutter max-w-2xl mx-auto py-16">
      <div className="bg-white p-6 sm:p-10 rounded-2xl border border-outline-variant shadow-2xl">
        <form
          className="space-y-8"
          onSubmit={(event) => {
            setAttempted(true);
            // Dua kelompok checkbox tidak ikut divalidasi browser, jadi
            // submitnya ditahan di sini sebelum sempat berangkat ke server.
            if (vendorTypes.length === 0 || eventTypes.length === 0) {
              event.preventDefault();
              return;
            }
            handleSubmit(event);
          }}
        >
          <HoneypotField />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <NameField
              id="vendor-pic"
              name="picName"
              label="Nama Lengkap PIC"
              placeholder="Nama penanggung jawab"
            />
            <div>
              <label htmlFor="vendor-business" className={UNDERLINE_LABEL}>
                Nama Usaha / Brand
              </label>
              <input
                required
                id="vendor-business"
                name="businessName"
                type="text"
                minLength={3}
                maxLength={80}
                placeholder="e.g. Dapur Ratna Catering"
                className={UNDERLINE_INPUT}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <PhoneField id="vendor-phone" label="Nomor WhatsApp Aktif" />
            <div>
              <label htmlFor="vendor-social" className={UNDERLINE_LABEL}>
                Instagram / Media Sosial Usaha
              </label>
              <input
                required
                id="vendor-social"
                name="social"
                type="text"
                minLength={3}
                maxLength={100}
                placeholder="@namausaha"
                className={UNDERLINE_INPUT}
              />
            </div>
          </div>

          <SelectField
            required
            id="vendor-domicile"
            name="domicile"
            label="Domisili Usaha"
            options={DOMICILES}
            placeholder="Pilih domisili usaha"
            otherPlaceholder="Sebutkan domisili usaha Anda"
          />

          <CheckboxGroup
            legend="Jenis Vendor / Layanan"
            name="vendorType"
            otherName="vendorTypeOther"
            options={VENDOR_TYPES}
            selected={vendorTypes}
            onToggle={toggle(setVendorTypes)}
            invalid={vendorTypeMissing}
          />

          <CheckboxGroup
            legend="Jenis Event yang Biasa Ditangani"
            name="eventTypes"
            otherName="eventTypesOther"
            options={EVENT_TYPES}
            selected={eventTypes}
            onToggle={toggle(setEventTypes)}
            invalid={eventTypesMissing}
          />

          <div>
            <label htmlFor="vendor-portfolio" className={UNDERLINE_LABEL}>
              Portfolio / Link Portfolio
            </label>
            <input
              required
              id="vendor-portfolio"
              name="portfolio"
              type="text"
              minLength={3}
              maxLength={200}
              placeholder="Instagram, website, Google Drive, atau portfolio online"
              className={UNDERLINE_INPUT}
            />
            <p className="text-xs text-secondary/80 mt-2">
              Bisa berupa Instagram, website, Google Drive, atau portfolio online.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <SelectField
              id="vendor-experience"
              name="experience"
              label="Sudah Berapa Lama Menjalankan Usaha?"
              options={EXPERIENCES}
              placeholder="Pilih lama usaha"
            />
            <SelectField
              id="vendor-collab-type"
              name="collabType"
              label="Bentuk Kolaborasi yang Diminati"
              options={COLLAB_TYPES}
              placeholder="Pilih bentuk kolaborasi"
            />
          </div>

          <div>
            <label htmlFor="vendor-offer" className={UNDERLINE_LABEL}>
              Ceritakan Singkat Peluang Kolaborasi yang Anda Tawarkan
            </label>
            <textarea
              id="vendor-offer"
              name="offer"
              rows={4}
              maxLength={1000}
              placeholder="Opsional. Misalnya paket khusus untuk acara di Kalih Signature, promosi bersama, atau bentuk kerja sama lain..."
              className={`${UNDERLINE_INPUT} resize-none`}
            />
          </div>

          {status === "error" && <FormError message={errorMessage} />}

          <div className="pt-2 text-center">
            <button
              type="submit"
              disabled={isBusy}
              className="bg-primary text-on-primary px-10 py-4 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:shadow-xl active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
            >
              {isBusy ? "Mengirim..." : "Daftar Jadi Vendor Partner"}
            </button>
            {/* Ditulis eksplisit supaya form ini tidak terbaca sebagai
                penerimaan otomatis setiap vendor yang mendaftar. */}
            <p className="text-xs text-secondary/80 leading-relaxed max-w-sm mx-auto mt-4">
              Setiap pendaftaran ditinjau lebih dulu oleh tim Kalih Signature. Mengirim formulir
              ini belum berarti kerja samanya disetujui.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
