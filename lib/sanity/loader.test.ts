import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanityLoader } from "./loader";

const SRC =
  "https://cdn.sanity.io/images/h8fke5co/production/abc-1800x1200.webp?rect=300,0,1200,1200&w=600&h=600&q=75&auto=format";

describe("sanityLoader", () => {
  it("mengganti lebar dan menskalakan tinggi sesuai rasio aslinya", () => {
    const url = new URL(sanityLoader({ src: SRC, width: 384 }));
    assert.equal(url.searchParams.get("w"), "384");
    assert.equal(url.searchParams.get("h"), "384");
    const lebar = new URL(sanityLoader({ src: SRC.replace("h=600", "h=315"), width: 1080 }));
    assert.equal(lebar.searchParams.get("h"), "567");
  });

  it("mempertahankan potongan, format, dan memakai kualitas yang diminta", () => {
    const url = new URL(sanityLoader({ src: SRC, width: 640, quality: 90 }));
    assert.equal(url.searchParams.get("rect"), "300,0,1200,1200");
    assert.equal(url.searchParams.get("auto"), "format");
    assert.equal(url.searchParams.get("q"), "90");
    assert.equal(url.host, "cdn.sanity.io");
  });
});
