import InlineScript from "@/components/ui/InlineScript";

// Semua nama ikon Material Symbols yang dipakai di situs ini. `icon_names` memotong font-nya
// jadi cuma glyph ini (~5 KB, bukan ~450 KB). WAJIB ditambah setiap memakai ikon baru: nama
// yang tidak ada di sini (atau salah ketik) tidak error, ikonnya cuma tidak pernah muncul.
// Dijaga urut abjad supaya nama kembar langsung kelihatan.
const ICON_NAMES = [
  "add",
  "arrow_back",
  "arrow_forward",
  "arrow_forward_ios",
  "call",
  "campaign",
  "chat",
  "check_circle",
  "child_care",
  "close",
  "delivery_dining",
  "directions",
  "expand_more",
  "family_restroom",
  "group",
  "groups",
  "handshake",
  "local_parking",
  "location_on",
  "menu",
  "park",
  "person",
  "remove",
  "schedule",
  "search",
  "star",
  "wifi",
  "zoom_in",
].join(",");

// `display=swap`, bukan `optional`: Chrome berhak membatalkan unduhan font `optional`, dan
// pernah teramati membuat ikonnya membeku sebagai teks. Kedipan `swap` sudah ditahan oleh
// kelas `icons-ready` di bawah.
export const MATERIAL_SYMBOLS_URL = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:FILL@0..1&icon_names=${ICON_NAMES}&display=swap`;

/**
 * Memuat stylesheet Material Symbols tanpa menahan render dan tanpa menunggu hidrasi: skrip
 * inline yang jalan saat HTML diurai, karena stylesheet Google Fonts sinkron adalah penahan
 * render terbesar di PageSpeed, dan useEffect membuat ikon di layar pertama baru muncul
 * setelah seluruh bundel JS dimuat.
 *
 * - media="print" sampai stylesheet-nya tiba, karena <link> dari skrip tetap menahan render.
 * - Glyph disembunyikan (globals.css) sampai kelas "icons-ready" dipasang, supaya teks
 *   ligatur mentah ("star", "menu") tidak berkelebat.
 * - Jaring pengaman 6 detik kalau font gagal atau Font Loading API tidak ada. Sengaja lama:
 *   tenggat pendek bisa habis di pemuatan pertama yang lambat dan memunculkan teks mentah.
 * - Navigasi <Link> tidak menjalankan skrip ini lagi, dan memang tidak perlu: kelasnya tetap
 *   menempel di <html> sepanjang kunjungan.
 */
const LOAD_ICON_FONT = `(function(){
var reveal=function(){document.documentElement.classList.add("icons-ready")};
var fallback=setTimeout(reveal,6000);
var done=function(){clearTimeout(fallback);reveal()};
var link=document.createElement("link");
link.rel="stylesheet";
link.href=${JSON.stringify(MATERIAL_SYMBOLS_URL)};
link.media="print";
link.onload=function(){
link.media="all";
if(!document.fonts){done();return}
document.fonts.load('24px "Material Symbols Outlined"').catch(function(){}).finally(done)
};
link.onerror=done;
document.head.appendChild(link)
})()`;

export default function DeferredIconFont() {
  return <InlineScript html={LOAD_ICON_FONT} />;
}
