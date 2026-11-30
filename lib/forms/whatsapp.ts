import { WHATSAPP_NUMBER_INTL } from "@/lib/constants";

/**
 * Form kontak, inquiry event, dan kolaborasi di homepage ujungnya tetap
 * percakapan WhatsApp — pesannya cuma disusun di sini supaya bentuknya seragam.
 */
export function buildWhatsAppUrl(lines: string[]): string {
  const text = encodeURIComponent(lines.join("\n"));
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER_INTL}&text=${text}`;
}

/**
 * Membuka WhatsApp dan memberi tahu apakah jendelanya benar-benar terbuka.
 *
 * Wajib dipanggil di awal handler submit, sebelum `await` apa pun: browser
 * hanya mengizinkan window.open selama masih dalam rangkaian langsung sebuah
 * klik, jadi memanggilnya setelah menunggu respons server akan diblokir.
 * Kalau tetap diblokir (setelan popup blocker), hasilnya false dan pemanggil
 * menampilkan tautan manual — bukan mengaku pesannya sudah terkirim.
 *
 * Fitur "noopener" sengaja tidak dioper ke window.open. Versi sebelumnya
 * mengopernya, dan spesifikasi HTML mewajibkan window.open mengembalikan null
 * setiap kali noopener (atau noreferrer, yang menyiratkannya) aktif, entah
 * jendelanya terbuka atau tidak. Akibatnya fungsi ini selalu melaporkan
 * "diblokir", dan tombol "Buka WhatsApp" tampil juga bagi pengunjung yang
 * WhatsApp-nya sudah terbuka, sehingga chat bisa terbuka dua kali. Pemutusan
 * akses balik yang dulu diberikan noopener sekarang dikerjakan dengan
 * mengosongkan `opener` pada jendela yang dikembalikan. Referrer tetap aman
 * tanpa noreferrer: header Referrer-Policy di next.config.ts hanya mengirim
 * origin ke domain lain.
 */
export function openWhatsApp(url: string): boolean {
  const opened = window.open(url, "_blank");
  if (opened) opened.opener = null;
  return opened !== null;
}
