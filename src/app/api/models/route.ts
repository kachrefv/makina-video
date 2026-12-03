import { NextResponse } from "next/server";
import { getApiKeyFromCookie } from "@/lib/auth";
import { fetchSeedanceModels } from "@/lib/openrouter";

export async function GET() {
  const apiKey = await getApiKeyFromCookie();
  const models = await fetchSeedanceModels(apiKey ?? undefined);
  return NextResponse.json({ models });
}
