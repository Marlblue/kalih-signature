import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { SUBMISSION_ID_PATTERN, newSubmissionId } from "./submission-id";

const realRandomUUID = crypto.randomUUID;

afterEach(() => {
  Object.defineProperty(crypto, "randomUUID", { value: realRandomUUID, configurable: true });
});

describe("newSubmissionId", () => {
  it("menghasilkan bentuk yang diterima route handler", () => {
    assert.match(newSubmissionId(), SUBMISSION_ID_PATTERN);
  });

  it("tetap menghasilkan UUID v4 di browser yang belum punya crypto.randomUUID", () => {
    // Chrome 90 dan Safari 14 masih ada di browserslist. Kalau cadangan ini
    // menghasilkan bentuk lain, penandanya dibuang server tanpa suara dan
    // kiriman ulang dari browser itu kembali ditulis dua kali.
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    for (let i = 0; i < 50; i++) {
      assert.match(newSubmissionId(), SUBMISSION_ID_PATTERN);
    }
  });

  it("tidak pernah memberi penanda yang sama untuk dua kiriman berbeda", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newSubmissionId()));
    assert.equal(ids.size, 200);
  });
});
