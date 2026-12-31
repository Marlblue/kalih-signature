import { defineField, defineType } from "sanity";

/**
 * Flyer promo di /hubungi. Tampil dan hilang sendiri menurut tanggalnya (lib/sanity/promo.ts),
 * jadi tim tidak perlu ingat menghapus flyer yang sudah lewat.
 */
export const promo = defineType({
  name: "promo",
  title: "Flyer Promo",
  type: "document",
  fields: [
    defineField({
      name: "judul",
      title: "Judul",
      type: "string",
      description: "Tampil di bawah flyer dan ikut di pesan WhatsApp. Contoh: Paket Ngopi Berdua.",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "gambar",
      title: "Gambar Flyer",
      type: "image",
      description: "Tampil utuh tanpa dipotong. Paling pas ukuran feed Instagram (4:5), lebar 1080px.",
      fields: [
        defineField({
          name: "alt",
          title: "Alt Text",
          type: "string",
          description: "Isi flyer dalam satu kalimat, termasuk harga dan syarat pentingnya.",
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required().assetRequired(),
    }),
    defineField({
      name: "mulai",
      title: "Mulai Tampil",
      type: "date",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "selesai",
      title: "Hari Terakhir",
      type: "date",
      description: "Flyer masih tampil sepanjang hari ini, lalu hilang sendiri besoknya.",
      validation: (rule) => rule.required().min(rule.valueOfField("mulai")),
    }),
    defineField({
      name: "tautan",
      title: "Tautan",
      type: "url",
      description: "Opsional. Kosongkan supaya flyer membuka WhatsApp Kalih dengan pesan soal promo ini.",
      validation: (rule) => rule.uri({ scheme: ["https"] }),
    }),
  ],
  orderings: [{ title: "Terbaru", name: "mulaiDesc", by: [{ field: "mulai", direction: "desc" }] }],
  preview: { select: { title: "judul", subtitle: "selesai", media: "gambar" } },
});
