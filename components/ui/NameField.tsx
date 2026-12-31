import { NAME_PATTERN } from "@/lib/forms/validate";
import { BOXED_INPUT, BOXED_LABEL, FIELD_ERROR, NIGHT_INPUT, NIGHT_LABEL, UNDERLINE_INPUT, UNDERLINE_LABEL } from "./formStyles";

/**
 * NAME_PATTERN server, diturunkan dari sumbernya supaya browser dan server tidak bisa
 * berselisih. Jangkarnya dibuang karena atribut `pattern` sudah terjangkar sendiri; dengan
 * "^" dan "$" ganda, isiannya diam-diam menolak semua nama.
 */
const ATTR_PATTERN = NAME_PATTERN.source.replace(/^\^/, "").replace(/\$$/, "");

/** Sudah tercakup pola, tapi ditulis terpisah supaya pesan browser menyebut kurang berapa huruf. */
const MIN_LENGTH = 3;
const MAX_LENGTH = 60;

type Props = {
  /** Harus unik di seluruh halaman; dipakai label untuk menunjuk isiannya. */
  id: string;
  /** Nama field yang sampai ke server: "name" di sebagian form, "picName" di sisanya. */
  name: string;
  label: string;
  placeholder: string;
  /** Isian berkotak untuk form di dalam panel; bawaannya bergaris bawah. */
  boxed?: boolean;
  /** Isian berlatar gelap, untuk halaman bersuasana malam. */
  malam?: boolean;
  /** Pesan galat di bawah isian, untuk form yang mematikan gelembung bawaan browser. */
  error?: string;
  autoComplete?: string;
};

/**
 * Isian nama orang atau instansi, dipakai bersama empat form supaya polanya selalu sama
 * dengan aturan server. Selalu wajib: kalau suatu saat ada yang opsional, ubah bersama
 * aturan server-nya, bukan lewat prop di sini.
 */
export default function NameField({ id, name, label, placeholder, boxed = false, malam = false, error, autoComplete }: Props) {
  return (
    <div>
      <label htmlFor={id} className={malam ? NIGHT_LABEL : boxed ? BOXED_LABEL : UNDERLINE_LABEL}>
        {label}
      </label>
      <input
        required
        id={id}
        name={name}
        type="text"
        minLength={MIN_LENGTH}
        maxLength={MAX_LENGTH}
        pattern={ATTR_PATTERN}
        title="Masukkan nama lengkap yang valid (minimal 3 huruf)"
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-galat` : undefined}
        className={malam ? NIGHT_INPUT : boxed ? BOXED_INPUT : UNDERLINE_INPUT}
      />
      {error && (
        <p id={`${id}-galat`} className={FIELD_ERROR}>
          {error}
        </p>
      )}
    </div>
  );
}
