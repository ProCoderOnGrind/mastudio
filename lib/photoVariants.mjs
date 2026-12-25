/**
 * The resized photo copies the site serves, shared by the script that makes
 * them (scripts/build-photos.mjs) and the loader that links to them
 * (lib/imageLoader.ts). Both sides have to agree on every name, or a photo 404s.
 *
 * Plain JavaScript because the script runs under Node without a TypeScript step.
 */

/** Widths offered for photos; also `deviceSizes` in next.config.ts. */
export const PHOTO_WIDTHS = [640, 1080, 1920, 2560, 3840];
/** Covers the 65px header logo on 1x and 2x screens. */
export const LOGO_WIDTH = 160;

/** Project grid, blog, portraits, logo. */
export const DEFAULT_QUALITY = 75;
/** The project viewer, where the photo is the whole screen. */
export const VIEWER_QUALITY = 90;

export const VARIANT_DIR = "/_photos";

const RESIZABLE = /\.(jpe?g|png|webp|avif)$/i;

/** Whether a source gets resized copies: YouTube posters and SVGs don't. */
export function hasVariants(src) {
  return src.startsWith("/") && RESIZABLE.test(src);
}

/** cyrb53: small, synchronous (the browser runs it too), 53 bits. */
function hash(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/**
 * The URL of one resized copy. CMS uploads carry curly quotes, commas and
 * percent-escapes in their names, which break `srcset` or need re-encoding on
 * some hosts, so copies are named by hash instead.
 */
export function variantPath(src, width, quality) {
  return `${VARIANT_DIR}/${hash(src)}-${width}-q${quality}.webp`;
}
