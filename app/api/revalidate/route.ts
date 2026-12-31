import { revalidateTag } from "next/cache";
import { parseBody } from "next-sanity/webhook";
import { type Bucket, getClientIp, isRateLimited } from "@/lib/forms/rate-limit";
import { PROMO_TAG } from "@/lib/sanity/promo";
import { ARTICLE_TAG } from "@/lib/sanity/queries";

/**
 * Webhook Sanity → cache artikel langsung dibuang, supaya artikel yang baru dipublish tampil
 * saat itu juga (tanpa ini /artikel/<slug> baru bisa 404 beberapa menit, karena daftar slug
 * ikut tersimpan di cache).
 *
 * Webhook-nya di sanity.io/manage → project Kalih → API → Webhooks: URL
 * https://kalihcoffee.com/api/revalidate, filter `_type in ["article", "promo"]`, trigger
 * create/update/delete, secret = SANITY_REVALIDATE_SECRET (env cPanel, lihat README).
 */

/** Longgar; yang ditahan cuma kiriman asing yang memaksa server menunggu parseBody. */
const PER_REVALIDATE: Bucket = { windowMs: 60 * 1000, max: 30 };

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (ip !== null && isRateLimited(`revalidate:${ip}`, PER_REVALIDATE)) {
    return new Response("Too Many Requests", { status: 429 });
  }

  // Ditolak sebelum parseBody: tanpa secret, parseBody tidak memeriksa tanda tangan tapi
  // tetap menunggu beberapa detik sebelum pulang.
  //
  // Tiga penolakan di bawah sengaja dibalas berbeda (503 secret tidak terbaca, 401 header
  // tidak sampai, 401 nilai beda), supaya bisa didiagnosis dari luar tanpa akses log
  // DomaiNesia. Yang terungkap cuma kondisi konfigurasi, bukan isi secret-nya.
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    console.error("SANITY_REVALIDATE_SECRET belum di-set; webhook revalidate ditolak.");
    return new Response("Revalidate not configured", { status: 503 });
  }

  try {
    // parseBody butuh NextRequest; Request biasa cukup karena yang dibaca
    // hanya header tanda tangan dan body-nya.
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(
      request as Parameters<typeof parseBody>[0],
      secret
    );

    // null = header tanda tangan tidak sampai (parseBody tidak memeriksa apa pun).
    if (isValidSignature === null) return new Response("Missing signature", { status: 401 });
    if (!isValidSignature) return new Response("Invalid signature", { status: 401 });
    if (!body?._type) return new Response("Bad Request", { status: 400 });

    // expire 0, bukan "max": dengan "max" pengunjung pertama sesudah publish masih dilayani
    // data lama (stale-while-revalidate). Untuk artikel baru itu berarti 404, karena daftar
    // slug yang dipakai memeriksa artikelnya juga masih yang lama.
    revalidateTag(body._type === "promo" ? PROMO_TAG : ARTICLE_TAG, { expire: 0 });
    return Response.json({ revalidated: true, now: Date.now() });
  } catch (err) {
    // Alasannya ke log, bukan ke balasan: pemanggil sahnya webhook Sanity yang
    // tidak membaca pesan, dan pemanggil tanpa tanda tangan sah tidak perlu tahu.
    console.error("Sanity revalidate webhook gagal:", err);
    return new Response("Revalidate failed", { status: 500 });
  }
}
