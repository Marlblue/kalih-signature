/**
 * Serialisasi JSON-LD untuk disuntikkan ke dalam <script type="application/ld+json">.
 *
 * JSON.stringify tidak meng-escape "<", jadi nilai yang memuat "</script>"
 * mengakhiri blok script-nya lebih awal dan sisanya dibaca browser sebagai HTML
 * biasa. Untuk JSON-LD yang isinya konstanta di kode itu tidak bisa dipicu
 * siapa pun, tapi headline dan description di halaman artikel datang dari
 * Sanity: judul artikel berisi "</script><script>..." cukup untuk menjalankan
 * skrip apa pun di origin situs ini, tersimpan permanen dan tersaji ke setiap
 * pembaca artikel itu.
 *
 * Validasi di skema Studio tidak menutupnya, karena pemegang SANITY_API_TOKEN
 * menulis langsung ke dataset tanpa melewati Studio sama sekali. Jadi yang
 * menahan harus ada di sisi render, di sini.
 *
 * Yang ditulis adalah escape enam karakter "<", bukan karakter "<" itu
 * sendiri. Keduanya "<" yang sama bagi parser JSON (termasuk milik Google),
 * tapi hanya bentuk escape-nya yang tidak berarti apa-apa bagi parser HTML yang
 * sedang mencari penutup tag. Catatan untuk yang menyunting berkas ini nanti:
 * backslash-nya harus tetap ganda di sumber TypeScript. Ditulis tunggal,
 * "<" di sumber JS berarti karakter "<" itu sendiri dan fungsi ini diam-
 * diam berubah jadi tidak melakukan apa-apa, tanpa ada yang gagal di mana pun
 * selain lib/safe-href.test.ts.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
