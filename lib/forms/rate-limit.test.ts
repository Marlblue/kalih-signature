import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  GLOBAL_FORM_SURGE,
  PER_FORM,
  PER_IP_BURST,
  PER_IP_DAILY,
  getClientIp,
  isRateLimited,
  warnOnGlobalFormSurge,
  type Bucket,
} from "./rate-limit";

function requestWith(headers: Record<string, string>): Request {
  return new Request("https://kalihcoffee.com/api/pesan", { headers });
}

describe("getClientIp", () => {
  it("mendahulukan X-Real-IP karena itu yang ditulis proxy sendiri", () => {
    assert.equal(getClientIp(requestWith({ "x-real-ip": "203.0.113.9" })), "203.0.113.9");
  });

  it("mengabaikan X-Forwarded-For yang dikarang saat X-Real-IP ada", () => {
    // Ini inti perbaikannya. Pengujian terhadap produksi pada 10 September 2026
    // membuktikan X-Forwarded-For diteruskan mentah: nilai kiriman menggantikan
    // isinya seluruhnya, sehingga menelusurinya dari kanan pun yang ditemukan
    // tetap nilai karangan pengirim. Selama X-Real-IP ada, isinya tidak boleh
    // ikut menentukan apa pun.
    const request = requestWith({
      "x-forwarded-for": "203.0.113.7",
      "x-real-ip": "192.0.2.44",
    });
    assert.equal(getClientIp(request), "192.0.2.44");
  });

  it("tidak bisa digeser walau penyerang mengarang kedua header sekaligus", () => {
    // Yang sampai ke app tetap X-Real-IP versi proxy; nilai kiriman dengan nama
    // yang sama tidak pernah muncul di sini. Yang diuji: begitu X-Real-IP ada,
    // apa pun isi X-Forwarded-For tidak menggeser kuncinya.
    const pertama = requestWith({ "x-forwarded-for": "203.0.113.7", "x-real-ip": "192.0.2.44" });
    const kedua = requestWith({ "x-forwarded-for": "198.51.100.9", "x-real-ip": "192.0.2.44" });
    assert.equal(getClientIp(pertama), getClientIp(kedua));
  });

  it("jatuh ke X-Forwarded-For hanya kalau X-Real-IP tidak ada", () => {
    // Cadangan untuk host lain yang memang menempelkan hop-nya sendiri. Di sana
    // entri terkanan yang bukan alamat privat adalah yang terluar dari
    // infrastruktur sendiri.
    const request = requestWith({ "x-forwarded-for": "1.1.1.1, 203.0.113.7, 10.0.0.5" });
    assert.equal(getClientIp(request), "203.0.113.7");
  });

  it("melewati alamat privat IPv4, IPv6, dan yang ter-map ke IPv6", () => {
    assert.equal(
      getClientIp(requestWith({ "x-forwarded-for": "203.0.113.7, 192.168.1.1, ::1" })),
      "203.0.113.7"
    );
    assert.equal(
      getClientIp(requestWith({ "x-forwarded-for": "203.0.113.7, ::ffff:172.16.0.1" })),
      "203.0.113.7"
    );
  });

  it("memakai hop terkanan kalau semuanya privat (akses dari jaringan lokal)", () => {
    assert.equal(getClientIp(requestWith({ "x-forwarded-for": "10.0.0.1, 192.168.1.2" })), "192.168.1.2");
  });

  it("mengembalikan null, bukan satu kunci bersama, saat tidak ada header IP", () => {
    // Dulu kasus ini jatuh ke string "unknown". Kelihatannya aman, padahal itu
    // kunci yang sama untuk semua orang: begitu web server ternyata tidak
    // meneruskan header apa pun, seluruh pengunjung berbagi satu jatah dan form
    // berhenti menerima siapa pun setelah lima submit.
    assert.equal(getClientIp(requestWith({})), null);
  });
});

describe("isRateLimited", () => {
  it("meloloskan sebanyak jatahnya lalu menahan sisanya", () => {
    const key = `uji-${Math.random()}`;
    for (let i = 0; i < PER_FORM.max; i++) {
      assert.equal(isRateLimited(key, PER_FORM), false, `submit ke-${i + 1} seharusnya lolos`);
    }
    assert.equal(isRateLimited(key, PER_FORM), true);
  });

  it("menghitung tiap kunci secara terpisah", () => {
    const first = `uji-a-${Math.random()}`;
    const second = `uji-b-${Math.random()}`;
    for (let i = 0; i < PER_FORM.max; i++) isRateLimited(first, PER_FORM);
    assert.equal(isRateLimited(first, PER_FORM), true);
    assert.equal(isRateLimited(second, PER_FORM), false);
  });

  it("tidak ikut mencatat percobaan yang sudah lewat jatah", () => {
    // Kalau yang sudah ditolak tetap dicatat, array waktunya tumbuh terus
    // selama seseorang menekan endpoint-nya, dan jendelanya ikut bergeser maju
    // sehingga kuncinya tidak pernah pulih.
    const bucket: Bucket = { windowMs: 50, max: 2 };
    const key = `uji-pulih-${Math.random()}`;

    assert.equal(isRateLimited(key, bucket), false);
    assert.equal(isRateLimited(key, bucket), false);
    for (let i = 0; i < 20; i++) assert.equal(isRateLimited(key, bucket), true);

    return new Promise<void>((resolve) => {
      setTimeout(() => {
        assert.equal(isRateLimited(key, bucket), false, "jatahnya harus pulih setelah jendela lewat");
        resolve();
      }, 60);
    });
  });
});

describe("pagu gabungan per IP", () => {
  it("lebih longgar dari jatah per form, tapi tetap jauh di bawah jumlah tujuh kunci", () => {
    // Ada tujuh kunci per-form (empat jenis di /api/pesan plus kolaborasi,
    // komunitas, dan legal-clinic). Tanpa pagu gabungan, jatah per-IP efektif
    // adalah 7 x PER_FORM.max, dan itulah yang membuat kuota email Apps Script
    // bisa habis oleh satu sumber saja.
    const JUMLAH_KUNCI_PER_FORM = 7;

    assert.ok(PER_IP_BURST.max > PER_FORM.max);
    assert.ok(PER_IP_BURST.max < PER_FORM.max * JUMLAH_KUNCI_PER_FORM);
  });

  it("membatasi jumlah harian jauh di bawah kuota email Apps Script", () => {
    // Kuota MailApp harian: 100 untuk akun konsumen. Pagu harian per IP harus
    // di bawah itu supaya satu sumber tidak bisa menghabiskannya sendirian.
    const KUOTA_EMAIL_KONSUMEN = 100;
    assert.ok(PER_IP_DAILY.max < KUOTA_EMAIL_KONSUMEN);
    assert.equal(PER_IP_DAILY.windowMs, 24 * 60 * 60 * 1000);
  });
});

/**
 * Seluruh pagu di atas bertumpu pada satu asumsi yang letaknya di luar repo ini:
 * X-Real-IP ditulis proxy sendiri dan tidak bisa dikarang pengirim. Kalau asumsi
 * itu batal, semua pagu per-IP berhenti menahan apa pun tanpa satu baris kode
 * pun berubah, dan tidak ada yang gagal. Pengamat ini yang membuat kondisi itu
 * terlihat.
 */
describe("pengamat lonjakan form global", () => {
  it("diam selama volumenya wajar, lalu memperingatkan tanpa menolak apa pun", () => {
    const errors: string[] = [];
    const asli = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
    };

    try {
      for (let i = 0; i < GLOBAL_FORM_SURGE.max; i++) warnOnGlobalFormSurge();
      assert.equal(errors.length, 0, "di bawah ambangnya tidak boleh ada peringatan");

      warnOnGlobalFormSurge();
      assert.equal(errors.length, 1);
      // Peringatannya harus menyebut header yang jadi pangkal kecurigaan, bukan
      // cuma bilang "terlalu banyak": yang membacanya perlu tahu apa yang harus
      // diperiksa.
      assert.match(errors[0], /X-Real-IP/);

      // Diulang berkala lewat warnPeriodically, bukan tiap permintaan. Kondisi
      // yang bertahan berjam-jam tidak boleh menenggelamkan isi log lain.
      for (let i = 0; i < 50; i++) warnOnGlobalFormSurge();
      assert.equal(errors.length, 1, "peringatan yang sama tidak boleh diulang tiap permintaan");
    } finally {
      console.error = asli;
    }
  });

  it("ambangnya di bawah kuota email harian, supaya peringatannya tidak terlambat", () => {
    // Ambang di atas kuota tidak ada gunanya: peringatannya baru tiba setelah
    // kuota MailApp habis, yaitu setelah notifikasi form berhenti sampai ke tim.
    const KUOTA_EMAIL_KONSUMEN = 100;
    assert.ok(GLOBAL_FORM_SURGE.max < KUOTA_EMAIL_KONSUMEN);
    assert.equal(GLOBAL_FORM_SURGE.windowMs, 60 * 60 * 1000);
  });
});

describe("langit-langit jumlah kunci", () => {
  it("banjir di satu bucket tidak membuang hitungan bucket lain", () => {
    // Satu Map dipakai bersama jatah form, pencarian artikel, dan laporan CSP.
    // Waktu langit-langitnya masih berlaku atas seluruh Map, kunci yang dibuang
    // adalah yang paling lama tidak disentuh di mana pun, jadi membanjiri
    // pencarian cukup untuk mengembalikan hitungan form seseorang ke nol.
    //
    // Date dipalsukan karena penyapuan hanya boleh berjalan sekali per menit.
    // Dengan waktu yang bisa digeser, isian bisa disiapkan lebih dulu tanpa
    // penyapuan berjalan di tengahnya, lalu dipicu tepat sekali.
    mock.timers.enable({ apis: ["Date"], now: 0 });

    try {
      const MAX_KUNCI_PER_BUCKET = 5000;
      const jam = 60 * 60 * 1000;
      const bucketForm: Bucket = { windowMs: jam, max: 1 };
      const bucketBanjir: Bucket = { windowMs: jam, max: 1 };

      // Tiga kunci "form" yang sudah penuh, dan paling lama tidak disentuh.
      const kunciForm = ["form-a", "form-b", "form-c"];
      for (const kunci of kunciForm) {
        assert.equal(isRateLimited(kunci, bucketForm), false);
      }

      // Dimajukan sedikit supaya ketiga kunci form benar-benar yang paling lama
      // tidak disentuh, bukan cuma kebetulan disisipkan lebih dulu. Tanpa jeda
      // ini semuanya bercap waktu sama dan yang menentukan urutan pembuangan
      // adalah stabilitas Array.sort, bukan hal yang sedang diuji.
      mock.timers.tick(1_000);

      for (let i = 0; i < MAX_KUNCI_PER_BUCKET + 1; i++) {
        isRateLimited(`banjir-${i}`, bucketBanjir);
      }

      // Lewat jarak minimal antar penyapuan, lalu picu tepat satu penyapuan.
      mock.timers.tick(61_000);
      isRateLimited("banjir-pemicu", bucketBanjir);

      for (const kunci of kunciForm) {
        assert.equal(
          isRateLimited(kunci, bucketForm),
          true,
          `hitungan "${kunci}" hilang karena banjir di bucket lain`
        );
      }
    } finally {
      mock.timers.reset();
    }
  });
});
