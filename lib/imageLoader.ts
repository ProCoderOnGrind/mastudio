"use client";
import { DEFAULT_QUALITY, hasVariants, variantPath } from "@/lib/photoVariants.mjs";

/**
 * Points next/image at the copies made by scripts/build-photos.mjs, so the
 * site needs no image service on the host.
 */
export default function imageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!hasVariants(src)) return src;
  return variantPath(src, width, quality ?? DEFAULT_QUALITY);
}
