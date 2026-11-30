import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { WHATSAPP_NUMBER_INTL } from "@/lib/constants";
import { buildWhatsAppUrl, openWhatsApp } from "./whatsapp";

describe("buildWhatsAppUrl", () => {
  it("memakai nomor yang sama dengan tautan WhatsApp lain di situs ini", () => {
    const url = new URL(buildWhatsAppUrl(["Halo"]));
    assert.equal(url.searchParams.get("phone"), WHATSAPP_NUMBER_INTL);
  });

  it("menyambung baris dengan baris baru, bukan spasi", () => {
    // Pesan WhatsApp-nya dibaca manusia di layar ponsel: satu baris panjang
    // berisi semua isian form praktis tidak terbaca.
    const url = new URL(buildWhatsAppUrl(["Nama: Rina", "Subjek: Reservasi"]));
    assert.equal(url.searchParams.get("text"), "Nama: Rina\nSubjek: Reservasi");
  });

  it("meng-encode karakter yang akan memotong query string-nya", () => {
    // "&" mentah akan terbaca sebagai pemisah parameter, jadi sisa pesannya
    // hilang tanpa ada yang gagal.
    const url = new URL(buildWhatsAppUrl(["Budi & Co", "phone=0"]));
    assert.equal(url.searchParams.get("text"), "Budi & Co\nphone=0");
  });
});

/**
 * window tidak ada di Node, jadi dipasang sebagai stub lewat defineProperty.
 * Berkas tes dijalankan node:test di proses sendiri, jadi stub ini tidak bocor
 * ke berkas tes lain.
 */
function stubWindowOpen(open: (...args: unknown[]) => unknown): void {
  Object.defineProperty(globalThis, "window", { value: { open }, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("openWhatsApp", () => {
  it("membuka di tab baru dan memutus akses balik ke halaman ini", () => {
    let args: unknown[] = [];
    const opened: { opener: unknown } = { opener: {} };
    stubWindowOpen((...received: unknown[]) => {
      args = received;
      return opened;
    });

    assert.equal(openWhatsApp("https://api.whatsapp.com/send?phone=62"), true);
    assert.deepEqual(args, ["https://api.whatsapp.com/send?phone=62", "_blank"]);
    assert.equal(opened.opener, null);
  });

  it("tidak mengoper noopener, yang membuat window.open selalu mengembalikan null", () => {
    // Stub ini meniru perilaku browser menurut spesifikasi HTML: dengan
    // noopener atau noreferrer, jawabannya null walaupun jendelanya terbuka.
    // Tes sebelumnya memakai stub yang selalu mengembalikan objek, sehingga
    // fungsi yang selalu melaporkan "diblokir" tetap lulus.
    stubWindowOpen((...received: unknown[]) => {
      const features = received[2];
      return typeof features === "string" && /noopener|noreferrer/.test(features)
        ? null
        : { opener: {} };
    });
    assert.equal(openWhatsApp("https://api.whatsapp.com/send?phone=62"), true);
  });

  it("melaporkan false saat popup blocker menahannya", () => {
    // Nilai balik inilah yang membuat pemanggilnya menampilkan tautan manual
    // alih-alih mengaku pesannya sudah terkirim.
    stubWindowOpen(() => null);
    assert.equal(openWhatsApp("https://api.whatsapp.com/send?phone=62"), false);
  });
});
