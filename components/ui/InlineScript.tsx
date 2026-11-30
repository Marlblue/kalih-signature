/**
 * Skrip yang dijalankan browser saat mengurai HTML, jauh sebelum hidrasi.
 * Dipakai untuk hal yang harus sudah benar di frame pertama dan tidak boleh
 * menunggu JavaScript aplikasi selesai diunduh.
 *
 * type="text/plain" saat dirender di browser (navigasi lewat <Link>) karena
 * skrip yang masuk lewat pembaruan DOM memang tidak pernah dieksekusi browser;
 * menandainya inert sekalian membungkam peringatan React soal tag <script> yang
 * dirender komponen. Pemanggilnya yang menangani jalur navigasi itu dengan cara
 * lain. Polanya diambil dari panduan Next "Preventing flash before hydration"
 * (node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md).
 */
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
