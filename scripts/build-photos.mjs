/**
 * Makes the resized WebP copies that lib/imageLoader.ts links to. Runs before
 * `next build`, which copies public/ into the exported site.
 *
 * Finished copies are kept in .next/cache, keyed by the photo's contents:
 * Cloudflare restores that folder between builds, so a CMS edit only pays for
 * the photos it added.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_QUALITY,
  hasVariants,
  LOGO_WIDTH,
  PHOTO_WIDTHS,
  VARIANT_DIR,
  variantPath,
  VIEWER_QUALITY,
} from "../lib/photoVariants.mjs";

// Next ships sharp, but pnpm only exposes it to Next itself.
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");
sharp.concurrency(1);

const root = path.resolve(import.meta.dirname, "..");
const cacheDir = path.join(root, ".next/cache/photos");
const outDir = path.join(root, "public", VARIANT_DIR);

const content = async (name) =>
  JSON.parse(await readFile(path.join(root, "content", `${name}.json`), "utf8"));

/** src -> the [width, quality] pairs the components ask for. */
async function wanted() {
  const jobs = new Map();
  const add = (src, quality, widths = PHOTO_WIDTHS) => {
    if (!src || !hasVariants(src)) return;
    const list = jobs.get(src) ?? [];
    for (const width of widths) {
      if (!list.some(([w, q]) => w === width && q === quality)) list.push([width, quality]);
    }
    jobs.set(src, list);
  };

  add("/mastudio/logo-seal.png", DEFAULT_QUALITY, [LOGO_WIDTH]);
  for (const project of (await content("projects")).projects) {
    add(project.images[0], DEFAULT_QUALITY);
    for (const src of project.images) add(src, VIEWER_QUALITY);
  }
  for (const post of (await content("posts")).posts) {
    add(post.image, DEFAULT_QUALITY);
    add(post.videoImage, DEFAULT_QUALITY);
    // Trimmed because data/posts.ts trims block sources before rendering them.
    for (const block of post.article ?? []) add(block?.src?.trim(), DEFAULT_QUALITY);
  }
  for (const founder of (await content("cofounders")).founders) add(founder.image, DEFAULT_QUALITY);
  return jobs;
}

let made = 0;

async function build(src, pairs) {
  const bytes = await readFile(path.join(root, "public", decodeURIComponent(src)));
  const key = createHash("sha1").update(bytes).digest("hex");
  const cached = (w, q) => path.join(cacheDir, `${key}-${w}-q${q}.webp`);

  const missing = pairs.filter(([w, q]) => !existsSync(cached(w, q)));
  if (missing.length) {
    // Decoded once and shared: decoding a 17 MB original per size is most of the cost.
    const { data, info } = await sharp(bytes)
      .rotate()
      .resize({ width: Math.max(...PHOTO_WIDTHS), withoutEnlargement: true })
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (const [width, quality] of missing) {
      const file = cached(width, quality);
      await sharp(data, { raw: info })
        .resize({ width, withoutEnlargement: true })
        // Half the time of the default effort for 0.5% more bytes; a build that hits
        // the host's 20-minute limit saves no cache, so the next one would fail too.
        .webp({ quality, effort: 2 })
        .toFile(`${file}.tmp`);
      // Renamed into place so an interrupted build can't leave half a photo in the cache.
      await rename(`${file}.tmp`, file);
      made++;
    }
  }
  for (const [w, q] of pairs) {
    await copyFile(cached(w, q), path.join(root, "public", variantPath(src, w, q)));
  }
}

const started = Date.now();
await mkdir(cacheDir, { recursive: true });
await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const queue = [...(await wanted())];
const total = queue.reduce((n, [, pairs]) => n + pairs.length, 0);
const photos = queue.length;
await Promise.all(
  Array.from({ length: os.availableParallelism() }, async () => {
    for (let job; (job = queue.shift()); ) await build(...job);
  }),
);
console.log(
  `Photos: ${total} copies of ${photos} photos, ${made} newly made, in ${Math.round((Date.now() - started) / 1000)}s`,
);
