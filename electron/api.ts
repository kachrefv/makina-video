import {
  fetchSeedanceModels,
  fetchVideoContentStream,
  pollVideoJob,
  submitVideoGeneration,
  verifyOpenRouterKey,
} from "../src/lib/openrouter";
import {
  CURATED_SEEDANCE_MODELS,
  type MediaAttachment,
  type VideoAspectRatio,
  type VideoJobRecord,
  type VideoResolution,
} from "../src/lib/seedance";
import { clearApiKey, getStoredApiKey, saveApiKey } from "./key-store";

type CreateVideosBody = {
  prompt?: string;
  model?: string;
  resolution?: VideoResolution;
  duration?: number;
  aspectRatio?: VideoAspectRatio;
  count?: number;
  generateAudio?: boolean;
  seed?: number;
  attachments?: MediaAttachment[];
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function handleApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  // /api/auth/session
  if (pathname === "/api/auth/session") {
    if (method === "GET") {
      const apiKey = await getStoredApiKey();
      if (!apiKey) return jsonResponse({ authenticated: false });

      const check = await verifyOpenRouterKey(apiKey);
      if (!check.valid) {
        await clearApiKey();
        return jsonResponse({ authenticated: false, error: check.error });
      }
      return jsonResponse({ authenticated: true, keyInfo: check.keyInfo });
    }

    if (method === "POST") {
      const body = (await request.json().catch(() => null)) as { apiKey?: string } | null;
      const apiKey = body?.apiKey?.trim() ?? "";
      if (!apiKey) {
        return jsonResponse({ error: "Veuillez fournir un jeton API OpenRouter." }, 400);
      }

      const check = await verifyOpenRouterKey(apiKey);
      if (!check.valid) {
        return jsonResponse({ error: check.error || "Jeton API OpenRouter invalide." }, 401);
      }

      await saveApiKey(apiKey);
      return jsonResponse({ authenticated: true, keyInfo: check.keyInfo });
    }

    if (method === "DELETE") {
      await clearApiKey();
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "Method Not Allowed" }, 405);
  }

  // /api/models
  if (pathname === "/api/models" && method === "GET") {
    const apiKey = await getStoredApiKey();
    const models = await fetchSeedanceModels(apiKey ?? undefined);
    return jsonResponse({ models });
  }

  // /api/videos
  if (pathname === "/api/videos" && method === "POST") {
    const apiKey = await getStoredApiKey();
    if (!apiKey) {
      return jsonResponse({ error: "Session OpenRouter expirée ou manquante." }, 401);
    }

    const body = (await request.json().catch(() => null)) as CreateVideosBody | null;
    const prompt = body?.prompt?.trim() ?? "";
    if (!prompt) {
      return jsonResponse({ error: "Le prompt vidéo est requis." }, 400);
    }

    const model = body?.model?.trim() || "bytedance/seedance-2.5-flash";
    if (!model.toLowerCase().includes("seedance")) {
      return jsonResponse({ error: "Seuls les modèles Seedance sont supportés." }, 400);
    }

    const resolution: VideoResolution = body?.resolution || "720p";
    const duration =
      typeof body?.duration === "number" && body.duration > 0 ? Math.round(body.duration) : 7;
    const aspectRatio: VideoAspectRatio = body?.aspectRatio || "9:16";
    const count = Math.min(4, Math.max(1, Number(body?.count ?? 1) || 1));
    const generateAudio = Boolean(body?.generateAudio);
    const baseSeed =
      typeof body?.seed === "number" && Number.isFinite(body.seed)
        ? Math.trunc(body.seed)
        : undefined;
    const attachments = Array.isArray(body?.attachments) ? body.attachments.slice(0, 4) : [];

    const modelMeta = CURATED_SEEDANCE_MODELS.find((m) => m.id === model);
    const modelName = modelMeta?.shortName ?? model.replace(/^bytedance\//i, "");

    const submissions = await Promise.allSettled(
      Array.from({ length: count }, (_, idx) =>
        submitVideoGeneration(apiKey, {
          model,
          prompt,
          resolution,
          duration,
          aspectRatio,
          generateAudio,
          seed: baseSeed !== undefined ? baseSeed + idx : undefined,
          attachments,
        })
      )
    );

    const jobs: VideoJobRecord[] = [];
    const errors: string[] = [];

    submissions.forEach((result, idx) => {
      if (result.status === "fulfilled") {
        jobs.push({
          id: result.value.id,
          prompt,
          model,
          modelName,
          resolution,
          duration,
          aspectRatio,
          generateAudio,
          seed: baseSeed !== undefined ? baseSeed + idx : undefined,
          status: result.value.status,
          createdAt: Date.now(),
          attachmentPreviews: attachments.map((a) => ({ name: a.name, role: a.role })),
        });
      } else {
        const msg = result.reason instanceof Error ? result.reason.message : "Échec de soumission.";
        errors.push(msg);
      }
    });

    if (jobs.length === 0) {
      const firstErr = submissions[0]?.status === "rejected" ? submissions[0].reason : null;
      const errStatus = (firstErr as { status?: number } | null)?.status;
      return jsonResponse(
        { error: errors[0] || "Impossible de lancer la génération vidéo." },
        errStatus === 401 || errStatus === 402 || errStatus === 400 ? errStatus : 502
      );
    }

    return jsonResponse({ jobs, errors }, 202);
  }

  // /api/videos/:jobId/content
  const contentMatch = pathname.match(/^\/api\/videos\/([^/]+)\/content$/);
  if (contentMatch && method === "GET") {
    const apiKey = await getStoredApiKey();
    if (!apiKey) return new Response("Unauthorized", { status: 401 });

    const jobId = decodeURIComponent(contentMatch[1]);
    const indexParam = Number(url.searchParams.get("index") ?? "0");
    const index = Number.isFinite(indexParam) && indexParam >= 0 ? Math.trunc(indexParam) : 0;
    const download = url.searchParams.get("download") === "1";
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

  // /api/videos/:jobId
  const jobMatch = pathname.match(/^\/api\/videos\/([^/]+)$/);
  if (jobMatch && method === "GET") {
    const apiKey = await getStoredApiKey();
    if (!apiKey) return jsonResponse({ error: "Non authentifié." }, 401);

    const jobId = decodeURIComponent(jobMatch[1]);
    const result = await pollVideoJob(apiKey, jobId);
    if (result.statusCode === 401) {
      return jsonResponse({ error: result.data.error || "Clé OpenRouter invalide." }, 401);
    }
    return jsonResponse(result.data, 200);
  }

  return jsonResponse({ error: "Not Found" }, 404);
}
