import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  outputFileTracingRoot: root,
  webpack(config) {
    // Explicit aliases: a parent-directory lockfile can otherwise confuse tsconfig-paths root detection.
    config.resolve.alias["@"] = path.join(root, "src");
    config.resolve.alias["@shared"] = path.join(root, "electron/shared");
    return config;
  },
};
