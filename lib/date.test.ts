import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatArticleDate, formatRelativeTime, isNotPastDate } from "./date";

describe("formatArticleDate", () => {
  it("menulis tanggal dalam bahasa Indonesia", () => {
    assert.equal(formatArticleDate("2026-08-28T05:00:00.000Z"), "28 Agustus 2026");
  });

  it("memakai zona waktu Jakarta, bukan zona waktu server", () => {
    // 27 Agustus 22:00 UTC sudah 28 Agustus 05:00 di Jakarta.
    assert.equal(formatArticleDate("2026-08-27T22:00:00.000Z"), "28 Agustus 2026");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-08-28T12:00:00.000Z");
  const agoBy = (ms: number) => new Date(now.getTime() - ms).toISOString();

  const cases: Array<[string, number, string]> = [
    ["di bawah semenit", 30_000, "baru saja"],
    ["menit", 5 * 60_000, "5 menit lalu"],
    ["jam", 12 * 3_600_000, "12 jam lalu"],
    ["hari", 3 * 86_400_000, "3 hari lalu"],
    ["minggu", 14 * 86_400_000, "2 minggu lalu"],
    ["bulan", 90 * 86_400_000, "3 bulan lalu"],
    ["tahun", 400 * 86_400_000, "1 tahun lalu"],
  ];

  for (const [label, elapsed, expected] of cases) {
    it(`menyebut selisih ${label} sebagai "${expected}"`, () => {
      assert.equal(formatRelativeTime(agoBy(elapsed), now), expected);
    });
  }

  it("membaca artikel berjadwal ke depan sebagai baru, bukan selisih minus", () => {
    const future = new Date(now.getTime() + 3_600_000).toISOString();
    assert.equal(formatRelativeTime(future, now), "baru saja");
  });
});

describe("isNotPastDate", () => {
  // 15 September 2026 pukul 06:00 WIB.
  const now = new Date("2026-09-14T23:00:00.000Z");

  it("menerima hari ini dan hari-hari sesudahnya menurut jam Jakarta", () => {
    // Di UTC tanggalnya masih 14 September; yang dipakai tetap tanggal Jakarta.
    assert.equal(isNotPastDate("2026-09-15", now), true);
    assert.equal(isNotPastDate("2026-12-01", now), true);
  });

  it("memberi kelonggaran satu hari untuk pengunjung di zona waktu di belakang WIB", () => {
    assert.equal(isNotPastDate("2026-09-14", now), true);
  });

  it("menolak tanggal yang sudah lewat lebih dari itu", () => {
    assert.equal(isNotPastDate("2026-09-13", now), false);
    assert.equal(isNotPastDate("2025-09-15", now), false);
  });
});
