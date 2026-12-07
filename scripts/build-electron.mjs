import { build } from "esbuild";

const common = {
  bundle: true,
  platform: "node",
  target: "node22",
  sourcemap: true,
  external: ["electron", "better-sqlite3", "pdf-parse"],
  loader: { ".sql": "text" },
  logLevel: "info",
};

await Promise.all([
  build({ ...common, entryPoints: ["electron/main/main.ts"], outfile: "dist-electron/main/main.js", format: "cjs" }),
  // Sandboxed preload must be a single CJS file.
  build({ ...common, entryPoints: ["electron/preload/index.ts"], outfile: "dist-electron/preload/index.js", format: "cjs" }),
]);
