import type { NextRequest } from "next/server";
import { getApiKeyFromCookie } from "@/lib/auth";
import { fetchVideoContentStream } from "@/lib/openrouter";

export const maxDuration = 60;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const apiKey = await getApiKeyFromCookie();
  if (!apiKey) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { jobId } = await context.params;
  const indexParam = Number(request.nextUrl.searchParams.get("index") ?? "0");
  const index = Number.isFinite(indexParam) && indexParam >= 0 ? Math.trunc(indexParam) : 0;
  const download = request.nextUrl.searchParams.get("download") === "1";
  const range = request.headers.get("range");

  const upstream = await fetchVideoContentStream(apiKey, jobId, index, range);

  if (!upstream.ok && upstream.status !== 206) {
    const errText = await upstream.text().catch(() => "Impossible de lire la vidéo.");
    return new Response(errText, { status: upstream.status });
  }

  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") || "video/mp4");
  const len = upstream.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);
  headers.set("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
  headers.set("Cache-Control", "private, max-age=3600");

  if (download) {
    const safeId = jobId.replace(/[^a-zA-Z0-9_-]/g, "");
    headers.set("Content-Disposition", `attachment; filename="makina-seedance-${safeId}.mp4"`);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}
