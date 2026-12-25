import type { NextConfig } from "next";
import { DEFAULT_QUALITY, LOGO_WIDTH, PHOTO_WIDTHS, VIEWER_QUALITY } from "./lib/photoVariants.mjs";

const nextConfig: NextConfig = {
  // Plain files in out/, so any static host can serve the site.
  output: "export",

  // Allow a phone on the same Wi-Fi to load the dev server's client assets.
  // Without this, Next 16 blocks cross-origin dev requests, so the page HTML
  // loads but the intro animation and project reveals (client JS) never run.
  allowedDevOrigins: ["192.168.1.44", "192.168.1.*", "192.168.56.1"],

  // Photos are resized once at build time (scripts/build-photos.mjs) instead of
  // on request: the host's image service has a monthly quota, and running out
  // of it took the whole site offline in December 2026.
  images: {
    // `pnpm dev` shows the originals; the copies only exist after a build.
    unoptimized: process.env.NODE_ENV === "development",
    loader: "custom",
    loaderFile: "./lib/imageLoader.ts",
    deviceSizes: PHOTO_WIDTHS,
    imageSizes: [LOGO_WIDTH],
    qualities: [DEFAULT_QUALITY, VIEWER_QUALITY],
  },
};

export default nextConfig;
