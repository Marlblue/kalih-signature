import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SARAN_MENU, panjangTerkirim, susunPesanan } from "./pesan-antar";

test("tiap saran menu tercantum di alt poster menu yang sedang tayang", () => {
  const sumber = readFileSync("components/MenuPosterGallery.tsx", "utf8");
  const alt = [...sumber.matchAll(/alt: "([^"]+)"/g)].map((cocok) => cocok[1]).join("\n");
  const hilang = SARAN_MENU.flatMap((kategori) => kategori.menu).filter((nama) => !alt.includes(nama));
  assert.deepEqual(hilang, []);
});

test("pesanan disusun satu menu per baris, catatan di akhir", () => {
  const items = [
    { nama: "Thai Tea", jumlah: 2 },
    { nama: "Mix Platter Royal", jumlah: 1 },
  ];
  assert.equal(susunPesanan(items, "  es sedikit\npedas "), "2x Thai Tea\n1x Mix Platter Royal\nCatatan: es sedikit pedas");
  assert.equal(susunPesanan(items, "  "), "2x Thai Tea\n1x Mix Platter Royal");
});

test("pesanan terpendek lolos minLength 5 server, dan baris baru dihitung dua", () => {
  assert.ok(susunPesanan([{ nama: "Teh", jumlah: 1 }], "").length >= 5);
  assert.equal(panjangTerkirim("a\nb"), 4);
});
