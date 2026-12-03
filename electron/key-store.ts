import { app, safeStorage } from "electron";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

let cachedKey: string | null | undefined;

function encryptedPath(): string {
  return path.join(app.getPath("userData"), "openrouter-key.enc");
}

function plainPath(): string {
  return path.join(app.getPath("userData"), "openrouter-key.txt");
}

export async function getStoredApiKey(): Promise<string | null> {
  if (cachedKey !== undefined) return cachedKey;

  try {
    const encFile = encryptedPath();
    if (existsSync(encFile) && safeStorage.isEncryptionAvailable()) {
      const buf = await fs.readFile(encFile);
      const val = safeStorage.decryptString(buf).trim();
      cachedKey = val || null;
      return cachedKey;
    }

    const txtFile = plainPath();
    if (existsSync(txtFile)) {
      const val = (await fs.readFile(txtFile, "utf8")).trim();
      cachedKey = val || null;
      return cachedKey;
    }
  } catch {
    cachedKey = null;
    return null;
  }

  cachedKey = null;
  return null;
}

export async function saveApiKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim();
  await fs.mkdir(app.getPath("userData"), { recursive: true });

  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(trimmed);
    await fs.writeFile(encryptedPath(), encrypted);
    await fs.rm(plainPath(), { force: true }).catch(() => {});
  } else {
    await fs.writeFile(plainPath(), trimmed, "utf8");
    await fs.rm(encryptedPath(), { force: true }).catch(() => {});
  }

  cachedKey = trimmed;
}

export async function clearApiKey(): Promise<void> {
  cachedKey = null;
  await Promise.all([
    fs.rm(encryptedPath(), { force: true }).catch(() => {}),
    fs.rm(plainPath(), { force: true }).catch(() => {}),
  ]);
}
