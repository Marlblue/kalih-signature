/**
 * Kelas tampilan isian form, dikumpulkan di satu tempat.
 *
 * Situs ini punya dua gaya isian: bergaris bawah (form panjang di /hubungi dan
 * Legal Clinic) dan berbingkai membulat (form pendek yang berujung ke WhatsApp).
 * Sebelumnya rangkaian kelasnya disalin utuh di tiap komponen — belasan
 * salinan string yang sama persis, dan satu penyesuaian gaya berarti menyunting
 * semuanya satu per satu dengan risiko ada yang terlewat.
 */

/** Isian bergaris bawah: dipakai form kolaborasi, komunitas, dan Legal Clinic. */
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
