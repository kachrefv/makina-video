import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

const apiDir = path.resolve("src/app/api");
const proxyFile = path.resolve("src/proxy.ts");
const stashDir = path.resolve(".electron-build-stash");
const stashApi = path.join(stashDir, "api");
const stashProxy = path.join(stashDir, "proxy.ts");

await fs.rm(stashDir, { recursive: true, force: true });
await fs.mkdir(stashDir, { recursive: true });

let movedApi = false;
let movedProxy = false;

try {
  if (existsSync(apiDir)) {
    await fs.rename(apiDir, stashApi);
    movedApi = true;
  }
  if (existsSync(proxyFile)) {
    await fs.rename(proxyFile, stashProxy);
    movedProxy = true;
  }

  execFileSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "build"],
    {
      stdio: "inherit",
      env: { ...process.env, MAKINA_ELECTRON: "1" },
      shell: process.platform === "win32",
    }
  );
} finally {
  if (movedApi && existsSync(stashApi)) {
    await fs.rename(stashApi, apiDir);
  }
  if (movedProxy && existsSync(stashProxy)) {
    await fs.rename(stashProxy, proxyFile);
  }
  await fs.rm(stashDir, { recursive: true, force: true });
}
