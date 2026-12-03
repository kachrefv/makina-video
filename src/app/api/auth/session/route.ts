import { NextResponse } from "next/server";
import { clearApiKeyCookie, getApiKeyFromCookie, setApiKeyCookie } from "@/lib/auth";
import { verifyOpenRouterKey } from "@/lib/openrouter";

export async function GET() {
  const apiKey = await getApiKeyFromCookie();
  if (!apiKey) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const check = await verifyOpenRouterKey(apiKey);
  if (!check.valid) {
    await clearApiKeyCookie();
    return NextResponse.json({ authenticated: false, error: check.error }, { status: 200 });
  }

  return NextResponse.json({
    authenticated: true,
    keyInfo: check.keyInfo,
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { apiKey?: string } | null;
  const apiKey = body?.apiKey?.trim() ?? "";

  if (!apiKey) {
    return NextResponse.json({ error: "Veuillez fournir un jeton API OpenRouter." }, { status: 400 });
  }

  const check = await verifyOpenRouterKey(apiKey);
  if (!check.valid) {
    return NextResponse.json(
      { error: check.error || "Jeton API OpenRouter invalide." },
      { status: 401 }
    );
  }

  await setApiKeyCookie(apiKey);
  return NextResponse.json({
    authenticated: true,
    keyInfo: check.keyInfo,
  });
}

export async function DELETE() {
  await clearApiKeyCookie();
  return NextResponse.json({ ok: true });
}
