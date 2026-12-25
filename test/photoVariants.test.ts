import { describe, it, expect } from "vitest";
import imageLoader from "@/lib/imageLoader";
import { PROJECTS } from "@/data/projects";
import { POSTS } from "@/data/posts";
import { variantPath } from "@/lib/photoVariants.mjs";

describe("resized photo copies", () => {
  const sources = [
    ...new Set([...PROJECTS.flatMap((p) => p.images), ...POSTS.flatMap((p) => p.image ?? [])]),
  ];

  it("gives every photo its own name", () => {
    const names = sources.map((src) => variantPath(src, 640, 75));
    expect(new Set(names).size).toBe(sources.length);
  });

  // CMS uploads carry quotes, commas and percent-escapes in their file names.
  it("uses only characters that are safe in a srcset and on any host", () => {
    for (const src of sources) {
      expect(variantPath(src, 640, 75)).toMatch(/^\/_photos\/[a-z0-9]+-640-q75\.webp$/);
    }
  });

  it("leaves images hosted elsewhere alone", () => {
    const poster = "https://i.ytimg.com/vi/abc/hqdefault.jpg";
    expect(imageLoader({ src: poster, width: 640 })).toBe(poster);
  });
});
