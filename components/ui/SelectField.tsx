"use client";

import { useState } from "react";
import { OTHER_OPTION } from "@/lib/forms/options";
import { UNDERLINE_INPUT, UNDERLINE_LABEL } from "./formStyles";

type Props = {
  /** Harus unik di seluruh halaman; dipakai label untuk menunjuk isiannya. */
  id: string;
  label: string;
  /** Nama field yang sampai ke server. */
  name: string;
  options: readonly string[];
  /** Baris pertama, yang tampil sebelum pengunjung memilih apa pun. */
  placeholder: string;
  required?: boolean;
  /**
   * Placeholder isian bebas yang muncul saat "Lainnya" dipilih.
   *
   * Ketiadaannya berarti daftar opsinya tertutup: tidak ada isian lanjutan, dan
   * "Lainnya" (kalau memang ada di daftarnya) terkirim apa adanya.
   */
  otherPlaceholder?: string;
  otherMinLength?: number;
  otherMaxLength?: number;
};

/**
 * Isian pilihan bergaris bawah, lengkap dengan isian bebas "Lainnya".
 *
 * Sebelumnya blok ini disalin tangan tujuh kali di empat form: label, select,
 * rangkaian kelas Tailwind, ikon panah yang diposisikan absolut, dan pada lima
 * di antaranya sebuah isian bebas yang muncul bersyarat di bawahnya. Yang
 * merepotkan bukan panjangnya, melainkan kewajiban yang ikut dibawa tiap
 * salinan ke sisi pemanggilnya: menyimpan state pilihannya sendiri, menamai
 * isian bantunya `<field>Other`, lalu ingat memanggil penukar nilai di
 * `prepare` sebelum submit supaya yang terkirim bukan kata "Lainnya" melainkan
 * apa yang diketik. Tiga langkah yang tidak ada hubungannya satu sama lain
 * kecuali lewat konvensi penamaan.
 *
 * Langkah ketiga itu yang paling gampang meleset, dan lesetnya senyap:
 * `<field>Other` tidak dikenali aturan validasi mana pun di app/api, jadi isian
 * yang tertinggal cuma diabaikan. Yang sampai ke Sheet adalah kata "Lainnya",
 * bukan jawaban pengunjung, dan tidak ada apa pun yang gagal.
 *
 * Di sini ketiganya jadi satu, dengan pola yang sama seperti PhoneField: yang
 * terlihat pengunjung adalah select dan isian bebasnya, sementara yang
 * benar-benar terkirim adalah input tersembunyi di bawah yang isinya sudah
 * diputuskan. Pemanggilnya tidak perlu menyimpan state apa pun dan tidak perlu
 * menyentuh FormData sama sekali.
 */
export default function SelectField({
  id,
  label,
  name,
  options,
  placeholder,
  required = false,
  otherPlaceholder,
  otherMinLength = 3,
  otherMaxLength = 60,
}: Props) {
  const [selected, setSelected] = useState("");
  const [otherValue, setOtherValue] = useState("");

  const isOther = otherPlaceholder !== undefined && selected === OTHER_OPTION;

  return (
    <div>
      <label htmlFor={id} className={UNDERLINE_LABEL}>
        {label}
      </label>
      <div className="relative">
        {/* Sengaja tanpa `name`: yang dikirim adalah input tersembunyi di bawah.
            Kalau select ini ikut bernama sama, FormData membawa dua nilai untuk
            satu field dan yang terbaca server belum tentu yang sudah ditukar
            dengan isian bebasnya. */}
        <select
          required={required}
          id={id}
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          className={`${UNDERLINE_INPUT} appearance-none pr-8`}
        >
          {/* Baris pertamanya hanya boleh dikunci pada isian yang wajib. Di
              isian opsional, pengunjung harus tetap bisa kembali ke keadaan
              belum memilih setelah terlanjur memilih sesuatu. */}
          <option value="" disabled={required}>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <span className="material-symbols-outlined absolute right-0 bottom-2 pointer-events-none text-secondary text-lg">
          expand_more
        </span>
      </div>
      {isOther && (
        <input
          required
          id={`${id}-other`}
          type="text"
          value={otherValue}
          onChange={(event) => setOtherValue(event.target.value)}
          minLength={otherMinLength}
          maxLength={otherMaxLength}
          // Isian ini muncul dan hilang mengikuti pilihan di atasnya, jadi label
          // tetap akan menggantung saat pilihannya bukan "Lainnya"; namanya
          // untuk pembaca layar diambil dari aria-label.
          aria-label={`${label} lainnya`}
          placeholder={otherPlaceholder}
          className={`${UNDERLINE_INPUT} mt-3`}
        />
      )}
      {/* Input tersembunyi tidak ikut divalidasi browser, jadi `required` tetap
          menempel di dua isian yang terlihat di atas. */}
      <input type="hidden" name={name} value={isOther ? otherValue : selected} />
    </div>
  );
}
