import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lebaranAktif, promosiRamadhan, ramadhanBerikutnya, tanggalWib } from "./musim";

const wib = (tanggal: string, jam = "12:00") => new Date(`${tanggal}T${jam}:00+07:00`);

describe("musim", () => {
  it("menghitung tanggal menurut WIB, bukan UTC", () => {
    assert.equal(tanggalWib(wib("2027-03-09", "00:30")), "2027-03-09");
    assert.equal(tanggalWib(wib("2027-03-09", "23:59")), "2027-03-09");
  });

  it("menyalakan Lebaran tepat di hari pertama sampai hari terakhir", () => {
    assert.equal(lebaranAktif(wib("2027-03-08", "23:59"), undefined), null);
    assert.equal(lebaranAktif(wib("2027-03-09", "00:00"), undefined)?.hijriah, 1448);
    assert.equal(lebaranAktif(wib("2027-03-21", "23:59"), undefined)?.hijriah, 1448);
    assert.equal(lebaranAktif(wib("2027-03-22", "00:00"), undefined), null);
  });

  it("mematuhi TEMA_LEBARAN dan mengabaikan nilai yang salah ketik", () => {
    assert.equal(lebaranAktif(wib("2027-03-10"), "mati"), null);
    assert.equal(lebaranAktif(wib("2026-12-29"), "nyala")?.hijriah, 1448);
    assert.equal(lebaranAktif(wib("2026-12-29"), "nyalaa"), null);
  });

  it("membuka promosi sebelum Ramadhan dan menutup reservasi sesudahnya", () => {
    assert.equal(promosiRamadhan(wib("2027-01-07")), null);
    assert.equal(promosiRamadhan(wib("2027-01-08"))?.hijriah, 1448);
    assert.equal(ramadhanBerikutnya(wib("2027-03-10")), null);
  });
});
