import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EMAIL_PATTERN,
  HONEYPOT_FIELD,
  NAME_PATTERN,
  PHONE_FREE_PATTERN,
  PHONE_ID_PATTERN,
  isBotSubmission,
  normalizeIdPhone,
  validateFields,
  type FieldRules,
} from "./validate";

function formOf(entries: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.set(key, value);
  return form;
}

describe("validateFields", () => {
  const rules: FieldRules = {
    name: { required: true, minLength: 3, maxLength: 10 },
    note: { maxLength: 5 },
  };

  it("mengembalikan nilai yang sudah di-trim", () => {
    const result = validateFields(formOf({ name: "  Budi  ", note: "" }), rules);
    assert.deepEqual(result, { ok: true, values: { name: "Budi", note: "" } });
  });

  it("menolak field wajib yang kosong atau cuma spasi", () => {
    assert.deepEqual(validateFields(formOf({ name: "   " }), rules), {
      ok: false,
      field: "name",
    });
  });

  it("menolak yang terlalu pendek dan terlalu panjang", () => {
    assert.deepEqual(validateFields(formOf({ name: "ab" }), rules), { ok: false, field: "name" });
    assert.deepEqual(validateFields(formOf({ name: "a".repeat(11) }), rules), {
      ok: false,
      field: "name",
    });
  });

  it("hanya meneruskan field yang dikenali aturan", () => {
    const result = validateFields(formOf({ name: "Budi", jahat: "<script>" }), rules);
    assert.equal(result.ok, true);
    assert.deepEqual(Object.keys(result.ok ? result.values : {}), ["name", "note"]);
  });

  it("memperlakukan entry non-string (file upload) sebagai kosong", () => {
    const form = new FormData();
    form.set("name", new File(["x"], "x.txt"));
    assert.deepEqual(validateFields(form, rules), { ok: false, field: "name" });
  });

  it("melewatkan field opsional yang kosong tanpa mengecek panjangnya", () => {
    const result = validateFields(formOf({ name: "Budi" }), rules);
    assert.deepEqual(result, { ok: true, values: { name: "Budi", note: "" } });
  });

  it("menolak nilai yang tidak lolos check", () => {
    const withCheck: FieldRules = { code: { required: true, check: (value) => value === "ok" } };
    assert.deepEqual(validateFields(formOf({ code: "bukan" }), withCheck), {
      ok: false,
      field: "code",
    });
  });

  it("menjalankan normalize setelah batas panjang diperiksa terhadap isian aslinya", () => {
    // Hasil normalize lebih panjang dari maxLength. Kalau urutannya terbalik,
    // isian yang lolos di browser akan ditolak server gara-gara rapiannya.
    const withNormalize: FieldRules = {
      code: { required: true, maxLength: 3, normalize: (value) => `+62${value}` },
    };
    assert.deepEqual(validateFields(formOf({ code: "812" }), withNormalize), {
      ok: true,
      values: { code: "+62812" },
    });
  });
});

describe("normalizeIdPhone", () => {
  it("mengganti nol di depan dengan +62, supaya Sheets tidak membuangnya", () => {
    assert.equal(normalizeIdPhone("081234567890"), "+6281234567890");
    assert.equal(normalizeIdPhone("0812-3456 7890"), "+6281234567890");
    assert.equal(normalizeIdPhone("0283 356789"), "+62283356789");
  });

  it("menyeragamkan bentuk 62..., +62 ..., dan seluler tanpa nol", () => {
    assert.equal(normalizeIdPhone("6281234567890"), "+6281234567890");
    assert.equal(normalizeIdPhone("+62 812-3456-7890"), "+6281234567890");
    assert.equal(normalizeIdPhone("81234567890"), "+6281234567890");
  });

  it("membiarkan nomor luar negeri tetap berawalan kodenya sendiri", () => {
    assert.equal(normalizeIdPhone("+1 415-555-0100"), "+14155550100");
  });
});

describe("isBotSubmission", () => {
  it("menandai submit yang mengisi field jebakan", () => {
    assert.equal(isBotSubmission(formOf({ [HONEYPOT_FIELD]: "http://spam" })), true);
  });

  it("meloloskan submit yang membiarkannya kosong", () => {
    assert.equal(isBotSubmission(formOf({ [HONEYPOT_FIELD]: "  " })), false);
    assert.equal(isBotSubmission(formOf({})), false);
  });
});

describe("pola isian", () => {
  it("PHONE_ID_PATTERN hanya menerima nomor Indonesia yang sudah berprefix +62", () => {
    assert.equal(PHONE_ID_PATTERN.test("+6282328080354"), true);
    assert.equal(PHONE_ID_PATTERN.test("082328080354"), false);
    assert.equal(PHONE_ID_PATTERN.test("+6212345"), false);
  });

  it("PHONE_FREE_PATTERN menerima nomor yang diketik apa adanya", () => {
    assert.equal(PHONE_FREE_PATTERN.test("081234567890"), true);
    assert.equal(PHONE_FREE_PATTERN.test("+62 812-3456-7890"), true);
    assert.equal(PHONE_FREE_PATTERN.test("0812"), false);
    assert.equal(PHONE_FREE_PATTERN.test("hubungi saya"), false);
  });

  it("NAME_PATTERN menerima nama beraksen tapi menolak angka", () => {
    assert.equal(NAME_PATTERN.test("Renée Kusuma-Wijaya"), true);
    assert.equal(NAME_PATTERN.test("Budi 123"), false);
  });

  it("NAME_PATTERN menerima apostrof lengkung dari keyboard iPhone dan nama bergelar", () => {
    assert.equal(NAME_PATTERN.test("Ma’ruf Amin"), true);
    assert.equal(NAME_PATTERN.test("Nur‘aini"), true);
    assert.equal(NAME_PATTERN.test("Budi Santoso, S.H."), true);
    assert.equal(NAME_PATTERN.test("Syafi'i"), true);
  });

  it("NAME_PATTERN tetap menolak simbol yang bukan bagian dari nama", () => {
    // × dan ÷ dulu ikut lolos karena berada di dalam rentang À-ÿ.
    assert.equal(NAME_PATTERN.test("Budi × Rina"), false);
    assert.equal(NAME_PATTERN.test("<script>"), false);
    assert.equal(NAME_PATTERN.test(", Budi"), false);
  });

  it("NAME_PATTERN tetap sah sebagai atribut pattern, yang dikompilasi dengan flag v", () => {
    // Cara browser memakai atribut pattern: dibungkus ^(?: ... )$ dengan flag v.
    // Pola yang tidak sah di bawah flag itu tidak menimbulkan error apa pun di
    // halaman; browser diam-diam berhenti memeriksanya.
    const attr = NAME_PATTERN.source.replace(/^\^/, "").replace(/\$$/, "");
    const asBrowser = new RegExp(`^(?:${attr})$`, "v");
    assert.equal(asBrowser.test("Ma’ruf Amin"), true);
    assert.equal(asBrowser.test("Budi 123"), false);
  });

  it("EMAIL_PATTERN menolak alamat tanpa domain atau berspasi", () => {
    assert.equal(EMAIL_PATTERN.test("halo@kalihcoffee.com"), true);
    assert.equal(EMAIL_PATTERN.test("halo@kalih"), false);
    assert.equal(EMAIL_PATTERN.test("ha lo@kalih.com"), false);
  });

  it("EMAIL_PATTERN menerima subdomain dan menolak titik kembar", () => {
    assert.equal(EMAIL_PATTERN.test("halo@mail.kalihcoffee.co.id"), true);
    // Bentuk polanya yang lama ([^\s@]+\.[^\s@]+) menerima ini, karena titik
    // ikut cocok di kedua sisi pemisahnya. Bentuk sekarang merangkai potongan
    // yang memang tidak boleh bertitik, jadi kekosongan di antara dua titik
    // tidak punya tempat untuk cocok.
    assert.equal(EMAIL_PATTERN.test("halo@kalih..com"), false);
    assert.equal(EMAIL_PATTERN.test("halo@.com"), false);
    assert.equal(EMAIL_PATTERN.test("halo@kalih."), false);
  });

  it("EMAIL_PATTERN selesai seketika untuk alamat panjang tanpa titik", () => {
    // Yang diuji bukan hasilnya (jelas false) melainkan bahwa mencapainya tidak
    // butuh penelusuran ulang tiap posisi pemisah. Pola lamanya kuadratik di
    // sini; panjangnya memang sudah ditahan maxLength di tiap route, tapi pola
    // ini dipakai ulang dan route berikutnya belum tentu ingat memasangnya.
    const panjang = `${"a".repeat(2000)}@${"b".repeat(2000)}`;
    const mulai = performance.now();
    assert.equal(EMAIL_PATTERN.test(panjang), false);
    assert.ok(
      performance.now() - mulai < 50,
      "pencocokan seharusnya linear terhadap panjang masukan"
    );
  });
});
