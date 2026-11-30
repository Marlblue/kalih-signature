import assert from "node:assert/strict";
import { describe, it } from "node:test";
import imageLoader from "./image-loader";
import { localImageVersions } from "./localImageVariants";

describe("imageLoader", () => {
  const src = "/event-hero/event-page.webp";
  const v = localImageVersions[src];

  it("memilih varian terkecil yang menutupi lebar yang diminta", () => {
    assert.equal(imageLoader({ src, width: 384 }), `/_img/w384${src}?v=${v}`);
    assert.equal(imageLoader({ src, width: 480 }), `/_img/w640${src}?v=${v}`);
  });

  it("memakai berkas asli kalau lebih lebar dari varian terbesar atau tanpa varian", () => {
    assert.equal(imageLoader({ src, width: 1920 }), `${src}?w=1920&v=${v}`);
    assert.equal(imageLoader({ src: "/tidak-dikenal.webp", width: 640 }), "/tidak-dikenal.webp?w=640");
  });

  it("meneruskan lebar ke CDN untuk URL absolut", () => {
    const url = new URL(imageLoader({ src: "https://images.unsplash.com/photo-1?w=1600&q=80&auto=format", width: 640, quality: 75 }));
    assert.equal(url.searchParams.get("w"), "640");
    assert.equal(url.searchParams.get("q"), "75");
    assert.equal(url.searchParams.get("auto"), "format");
  });
});
