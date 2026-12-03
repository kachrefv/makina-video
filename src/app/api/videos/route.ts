import { NextResponse } from "next/server";
import { getApiKeyFromCookie } from "@/lib/auth";
import { submitVideoGeneration } from "@/lib/openrouter";
import {
  CURATED_SEEDANCE_MODELS,
  type MediaAttachment,
  type VideoAspectRatio,
  type VideoJobRecord,
  type VideoResolution,
} from "@/lib/seedance";

export const maxDuration = 60;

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

export async function POST(request: Request) {
  const apiKey = await getApiKeyFromCookie();
  if (!apiKey) {
    return NextResponse.json({ error: "Session OpenRouter expirée ou manquante." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as CreateVideosBody | null;
  const prompt = body?.prompt?.trim() ?? "";
  if (!prompt) {
    return NextResponse.json({ error: "Le prompt vidéo est requis." }, { status: 400 });
  }

  const model = body?.model?.trim() || "bytedance/seedance-2.5-flash";
  if (!model.toLowerCase().includes("seedance")) {
    return NextResponse.json({ error: "Seuls les modèles Seedance sont supportés." }, { status: 400 });
  }

  const resolution: VideoResolution = body?.resolution || "720p";
  const duration = typeof body?.duration === "number" && body.duration > 0 ? Math.round(body.duration) : 7;
  const aspectRatio: VideoAspectRatio = body?.aspectRatio || "9:16";
  const count = Math.min(4, Math.max(1, Number(body?.count ?? 1) || 1));
  const generateAudio = Boolean(body?.generateAudio);
  const baseSeed = typeof body?.seed === "number" && Number.isFinite(body.seed) ? Math.trunc(body.seed) : undefined;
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
    const status = (firstErr as { status?: number } | null)?.status;
    return NextResponse.json(
      { error: errors[0] || "Impossible de lancer la génération vidéo." },
      { status: status === 401 || status === 402 || status === 400 ? status : 502 }
    );
  }

  return NextResponse.json({ jobs, errors }, { status: 202 });
}
