"use client";

import { useState } from "react";
import {
  PREFIXED_FIELD_INPUT,
  PREFIXED_FIELD_LABEL,
  PREFIXED_FIELD_WRAPPER,
  UNDERLINE_LABEL,
} from "./formStyles";

const PREFIX = "+62";

/**
 * Aturan yang sama dengan PHONE_ID_PATTERN di lib/forms/validate.ts, ditulis
 * dalam bentuk yang dimengerti atribut `pattern` (yang tidak menerima flag dan
 * selalu terjangkar di kedua ujungnya).
 *
 * Negative lookahead di depan menolak nomor yang seluruh angkanya sama
 * ("88888888888" dan sejenisnya): bentuk itu lolos pola server, tapi tidak
 * pernah jadi nomor sungguhan, dan yang menanggung akibatnya adalah tim yang
 * mencoba menghubunginya.
 */
const LOCAL_NUMBER_PATTERN = "(?!(\\d)\\1{7,12}$)8[0-9]{7,12}";

type Props = {
  /** Harus unik di seluruh halaman; dipakai label untuk menunjuk isiannya. */
  id: string;
  label: string;
};

/**
 * Isian nomor WhatsApp Indonesia dengan awalan "+62" yang tidak ikut diketik.
 *
 * Sebelumnya blok ini disalin utuh di beberapa form (KOL, komunitas, dan lainnya),
 * lengkap dengan pattern, title, placeholder, dan satu rangkaian kelas Tailwind
 * yang tidak pernah masuk formStyles.ts. Yang paling merepotkan bukan
 * panjangnya, melainkan bahwa tiap salinan juga membawa kewajiban di sisi
 * pemanggilnya: menyimpan state angkanya sendiri, lalu ingat menimpa
 * `formData` dengan `+62` di depannya saat submit. Satu form baru yang lupa
 * langkah kedua akan mengirim "812xxxxxxxx" apa adanya, dan itu ditolak
 * PHONE_ID_PATTERN di server dengan pesan yang tidak menjelaskan apa-apa.
 *
 * Di sini keduanya jadi satu: yang terlihat pengunjung cuma angka lokalnya, dan
 * yang benar-benar terkirim adalah input tersembunyi di bawah yang sudah
 * lengkap dengan prefiksnya. Pemanggilnya tidak perlu tahu apa-apa soal itu.
 */
export default function PhoneField({ id, label }: Props) {
  const [localNumber, setLocalNumber] = useState("");

  return (
    <div>
      <label htmlFor={id} className={UNDERLINE_LABEL}>
        {label}
      </label>
      <div className={PREFIXED_FIELD_WRAPPER}>
        <span className={PREFIXED_FIELD_LABEL}>{PREFIX}</span>
        {/* Sengaja tanpa `name`: yang dikirim adalah input tersembunyi di bawah.
            Kalau keduanya bernama "phone", FormData membawa dua nilai untuk satu
            field dan yang terbaca server belum tentu yang berprefix. */}
        <input
          required
          id={id}
          type="tel"
          inputMode="numeric"
          value={localNumber}
          onChange={(event) => setLocalNumber(event.target.value.replace(/\D/g, ""))}
          minLength={8}
          maxLength={13}
          pattern={LOCAL_NUMBER_PATTERN}
          title="Masukkan nomor WhatsApp yang valid, harus diawali angka 8, contoh: 812xxxxxxxx"
          placeholder="812xxxxxxxx"
          className={PREFIXED_FIELD_INPUT}
        />
      </div>
      {/* Input tersembunyi tidak ikut divalidasi browser, jadi `required` dan
          `pattern` tetap menempel di isian yang terlihat di atas. */}
      <input type="hidden" name="phone" value={`${PREFIX}${localNumber}`} />
    </div>
  );
}
