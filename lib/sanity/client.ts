import { createClient } from "next-sanity";
import { SANITY_API_VERSION, SANITY_DATASET, SANITY_PROJECT_ID } from "./env";

export const sanityClient = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: SANITY_API_VERSION,
  useCdn: true,
  // Dinyatakan di sini, bukan dibiarkan diwarisi dari apiVersion. Bawaannya
  // baru berubah dari "raw" jadi "published" pada API v2025-02-19, dan
  // "raw" ikut menarik dokumen draft: artikel yang belum selesai ditulis akan
  // muncul di grid /artikel, bisa dibuka lewat slug-nya, dan ikut masuk
  // sitemap. Tidak ada error apa pun yang memberitahu, jadi cukup satu env
  // yang hilang atau satu versi yang diturunkan untuk menayangkannya diam-diam.
  perspective: "published",
});
