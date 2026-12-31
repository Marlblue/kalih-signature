/**
 * Kelas tampilan isian form, dikumpulkan di satu tempat.
 *
 * Situs ini punya dua gaya isian: bergaris bawah (form panjang di /hubungi dan
 * /vendor) dan berbingkai membulat (form pendek yang berujung ke WhatsApp).
 * Sebelumnya rangkaian kelasnya disalin utuh di tiap komponen — belasan
 * salinan string yang sama persis, dan satu penyesuaian gaya berarti menyunting
 * semuanya satu per satu dengan risiko ada yang terlewat.
 */

/** Isian bergaris bawah: dipakai form kolaborasi, komunitas, dan vendor. */
export const UNDERLINE_INPUT =
  "w-full border-0 border-b border-outline-variant bg-transparent py-2 px-0 focus:border-primary focus:ring-0 transition-colors outline-none placeholder:text-secondary/60";

/** Label kecil di atas isian bergaris bawah. */
export const UNDERLINE_LABEL =
  "block text-xs font-bold uppercase tracking-widest text-primary mb-2";

/**
 * Isian bergaris bawah yang punya awalan tetap di sebelah kiri (mis. "+62").
 *
 * Garis bawahnya pindah ke pembungkus supaya awalan dan isiannya berbagi satu
 * garis, jadi input-nya sendiri tidak boleh punya border lagi. Dua kelas ini
 * selalu dipakai berpasangan.
 */
export const PREFIXED_FIELD_WRAPPER =
  "flex items-center border-b border-outline-variant focus-within:border-primary transition-colors";

export const PREFIXED_FIELD_INPUT =
  "w-full border-0 bg-transparent py-2 px-0 focus:ring-0 outline-none placeholder:text-secondary/60";

/** Awalan tetap di kiri isian berprefix. */
export const PREFIXED_FIELD_LABEL = "py-2 pr-1 text-secondary select-none";

/**
 * Isian berkotak untuk form di dalam panel (pesan antar di /hubungi). Bingkai dan placeholder-nya
 * lebih gelap dari dua gaya lain supaya lolos kontras AA, dan hurufnya 16px karena iOS
 * memperbesar halaman saat isian yang lebih kecil dari itu disentuh.
 */
const BOXED_FRAME =
  "rounded-xl border border-secondary/70 bg-white text-base transition-colors";

const BOXED_PLACEHOLDER = "outline-none placeholder:text-secondary/90";

export const BOXED_INPUT = `block min-h-12 w-full px-4 py-3 ${BOXED_FRAME} ${BOXED_PLACEHOLDER} focus:border-primary focus:ring-2 focus:ring-primary/25 aria-invalid:border-red-700`;

export const BOXED_LABEL = "mb-1.5 block text-sm font-bold text-primary";

export const BOXED_PREFIX_WRAPPER = `flex min-h-12 items-center px-4 ${BOXED_FRAME} focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25 has-aria-invalid:border-red-700`;

export const BOXED_PREFIX_INPUT = `w-full min-w-0 border-0 bg-transparent py-3 pl-1 focus:ring-0 ${BOXED_PLACEHOLDER}`;

export const FIELD_ERROR = "mt-1.5 text-sm font-medium text-red-700";

/** Isian berlatar gelap di /ramadhan, yang seluruh halamannya bersuasana malam. */
const NIGHT_FRAME =
  "rounded-xl border border-krem/45 bg-malam text-base text-krem transition-colors scheme-dark hover:border-krem/70";

const NIGHT_PLACEHOLDER = "outline-none placeholder:text-krem/60";

export const NIGHT_INPUT = `block min-h-12 w-full px-4 py-3 ${NIGHT_FRAME} ${NIGHT_PLACEHOLDER} focus:border-white focus:ring-2 focus:ring-white/40`;

export const NIGHT_LABEL = "mb-1.5 block text-sm font-bold text-krem";

export const NIGHT_PREFIX_WRAPPER = `flex min-h-12 items-center px-4 ${NIGHT_FRAME} focus-within:border-white focus-within:ring-2 focus-within:ring-white/40`;

export const NIGHT_PREFIX_INPUT = `w-full min-w-0 border-0 bg-transparent py-3 pl-1 focus:ring-0 ${NIGHT_PLACEHOLDER}`;

export const NIGHT_PREFIX_LABEL = "py-2 pr-1 text-krem/80 select-none";

/** Padding isian membulat: lebih rapat di layar kecil. */
export const FIELD_PADDING_COMPACT = "px-4 py-3.5 sm:px-6 sm:py-4";

/** Padding isian membulat yang lega di semua ukuran layar. */
export const FIELD_PADDING_ROOMY = "px-6 py-4";

type RoundedFieldOptions = {
  /** Kelas latar isian — menyesuaikan warna kartu tempat form-nya berada. */
  background: "bg-white" | "bg-surface";
  padding?: string;
  /** Beri ruang untuk ikon panah dan matikan tampilan select bawaan browser. */
  select?: boolean;
};

/** Isian berbingkai membulat: form kontak, inquiry event, dan kolaborasi homepage. */
export function roundedField({
  background,
  padding = FIELD_PADDING_COMPACT,
  select = false,
}: RoundedFieldOptions): string {
  return [
    "w-full",
    padding,
    select ? "pr-11 sm:pr-12" : "",
    "rounded-lg border border-black/10",
    background,
    "focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all outline-none",
    select ? "appearance-none" : "",
  ]
    .filter(Boolean)
    .join(" ");
}
