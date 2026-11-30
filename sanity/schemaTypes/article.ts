import { defineArrayMember, defineField, defineType } from "sanity";

export const article = defineType({
  name: "article",
  title: "Artikel",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Judul",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "topic",
      title: "Topik",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "excerpt",
      title: "Ringkasan",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required().max(240),
    }),
    defineField({
      name: "coverImage",
      title: "Gambar Sampul",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alt Text",
          type: "string",
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "content",
      title: "Isi Artikel",
      type: "array",
      // Daftar style dibatasi ke yang benar-benar punya perender di
      // app/(site)/artikel/[slug]/page.tsx. Dibiarkan terbuka, Studio
      // menawarkan H1 sampai H6 dan Quote sekaligus, sementara halaman artikel
      // cuma menggayakan Normal, H2, H3, dan Quote: sisanya jatuh ke perender
      // bawaan dan keluar sebagai paragraf biasa. Editor melihatnya benar di
      // panel editor, pembaca melihatnya jadi teks datar, dan tidak ada error
      // apa pun di antara keduanya.
      of: [
        {
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "Heading", value: "h2" },
            { title: "Sub Heading", value: "h3" },
            { title: "Kutipan", value: "blockquote" },
          ],
        },
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      // Semua opsional supaya artikel lama tetap valid tanpa diisi ulang: yang
      // kosong jatuh ke Judul dan Ringkasan di generateMetadata. Bentuknya sama
      // persis dengan field `seo` di nawwaf_friends, supaya skrip upload di
      // repo automation memakai satu cara mengisi untuk kedua situs.
      description: "Semua opsional: yang kosong memakai Judul dan Ringkasan.",
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({
          name: "seoTitle",
          title: "SEO Title",
          type: "string",
          description:
            "Judul di tab browser dan hasil Google, tampil apa adanya (tanpa tambahan \"| Kalih Signature\"). Maks. 60 karakter.",
          validation: (rule) => rule.max(60).warning(),
        }),
        defineField({
          name: "metaDescription",
          title: "Meta Description",
          type: "text",
          rows: 2,
          description: "150-160 karakter. Kosongkan untuk memakai Ringkasan.",
          validation: (rule) => rule.max(160).warning(),
        }),
        defineField({ name: "focusKeyword", title: "Focus Keyword", type: "string" }),
        defineField({
          name: "secondaryKeywords",
          title: "Secondary Keywords",
          type: "array",
          of: [defineArrayMember({ type: "string" })],
          options: { layout: "tags" },
        }),
        defineField({ name: "ogTitle", title: "OG Title (Facebook/WhatsApp)", type: "string" }),
        defineField({
          name: "ogDescription",
          title: "OG Description (Facebook/WhatsApp)",
          type: "text",
          rows: 2,
        }),
        defineField({ name: "twitterTitle", title: "Twitter Title", type: "string" }),
        defineField({ name: "twitterDescription", title: "Twitter Description", type: "text", rows: 2 }),
        defineField({
          name: "faq",
          title: "FAQ",
          type: "array",
          description: "Tidak tampil di halaman; hanya dikirim sebagai FAQ schema untuk Google.",
          of: [
            defineArrayMember({
              type: "object",
              name: "faqItem",
              fields: [
                defineField({
                  name: "question",
                  title: "Pertanyaan",
                  type: "string",
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: "answer",
                  title: "Jawaban",
                  type: "text",
                  rows: 3,
                  validation: (rule) => rule.required(),
                }),
              ],
              preview: { select: { title: "question" } },
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "publishedAt",
      title: "Tanggal Terbit",
      type: "datetime",
      // Opsional. Dibiarkan kosong, tanggal yang dipakai adalah tanggal
      // dokumen ini dibuat (`_createdAt`) — lihat coalesce di
      // lib/sanity/queries.ts. Diisi hanya kalau artikelnya perlu bertanggal
      // lain dari saat pembuatannya, misalnya tulisan lama yang baru
      // dipindahkan ke Studio.
      description:
        "Kosongkan untuk memakai tanggal artikel ini dibuat. Isi hanya kalau perlu tanggal lain.",
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "topic", media: "coverImage" },
  },
});
