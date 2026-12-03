import { build } from "esbuild";

await build({
  entryPoints: {
    main: "electron/main.ts",
    preload: "electron/preload.ts",
  },
  outdir: "dist-electron",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  sourcemap: true,
  external: ["electron"],
  alias: { "@": "./src" },
  logLevel: "info",
});
