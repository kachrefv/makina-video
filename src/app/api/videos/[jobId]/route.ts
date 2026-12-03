import { NextResponse, type NextRequest } from "next/server";
import { getApiKeyFromCookie } from "@/lib/auth";
import { pollVideoJob } from "@/lib/openrouter";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const apiKey = await getApiKeyFromCookie();
  if (!apiKey) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const { jobId } = await context.params;
  if (!jobId) {
    return NextResponse.json({ error: "Identifiant de tâche manquant." }, { status: 400 });
  }

  const result = await pollVideoJob(apiKey, jobId);
  if (result.statusCode === 401) {
    return NextResponse.json({ error: result.data.error || "Clé OpenRouter invalide." }, { status: 401 });
  }

  return NextResponse.json(result.data, { status: 200 });
}
