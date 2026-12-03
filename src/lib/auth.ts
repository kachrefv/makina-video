import { cookies } from "next/headers";

export const OPENROUTER_COOKIE = "mk_or_key";

export async function getApiKeyFromCookie(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(OPENROUTER_COOKIE)?.value?.trim();
  return value || null;
}

export async function setApiKeyCookie(apiKey: string): Promise<void> {
  const store = await cookies();
  store.set(OPENROUTER_COOKIE, apiKey.trim(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearApiKeyCookie(): Promise<void> {
  const store = await cookies();
  store.delete(OPENROUTER_COOKIE);
}
