import {
  mergeSeedanceModels,
  type MediaAttachment,
  type OpenRouterKeyInfo,
  type SeedanceModel,
  type VideoAspectRatio,
  type VideoJobStatus,
  type VideoResolution,
} from "./seedance";

export const OPENROUTER_BASE = "https://openrouter.ai/api/v1";

function buildHeaders(apiKey?: string, includeJson = false): HeadersInit {
  const headers: Record<string, string> = {
    "HTTP-Referer": "https://makina.studio",
    "X-Title": "Makina Video",
  };
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
  if (includeJson) headers["Content-Type"] = "application/json";
  return headers;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (obj.error && typeof obj.error === "object") {
    const nested = obj.error as Record<string, unknown>;
    if (typeof nested.message === "string" && nested.message) return nested.message;
  }
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  return fallback;
}

export async function verifyOpenRouterKey(apiKey: string): Promise<{
  valid: boolean;
  keyInfo?: OpenRouterKeyInfo;
  error?: string;
}> {
  try {
    const res = await fetch(`${OPENROUTER_BASE}/key`, {
      method: "GET",
      headers: buildHeaders(apiKey),
      cache: "no-store",
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        valid: false,
        error: extractErrorMessage(json, `OpenRouter a refusé la clé (${res.status})`),
      };
    }

    const data = (json && typeof json === "object" && "data" in json ? json.data : json) as OpenRouterKeyInfo;
    return { valid: true, keyInfo: data };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Impossible de joindre OpenRouter.",
    };
  }
}

let cachedModels: SeedanceModel[] | null = null;
let cachedModelsAt = 0;
const MODELS_TTL_MS = 5 * 60 * 1000;

export async function fetchSeedanceModels(apiKey?: string): Promise<SeedanceModel[]> {
  if (cachedModels && Date.now() - cachedModelsAt < MODELS_TTL_MS) {
    return cachedModels;
  }
  try {
    const res = await fetch(`${OPENROUTER_BASE}/videos/models`, {
      method: "GET",
      headers: buildHeaders(apiKey),
      cache: "no-store",
    });
    if (!res.ok) return mergeSeedanceModels(null);
    const json = (await res.json().catch(() => null)) as { data?: unknown[] } | null;
    const merged = mergeSeedanceModels((json?.data as never[]) ?? null);
    cachedModels = merged;
    cachedModelsAt = Date.now();
    return merged;
  } catch {
    return cachedModels ?? mergeSeedanceModels(null);
  }
}

export type SubmitVideoParams = {
  model: string;
  prompt: string;
  resolution: VideoResolution;
  duration: number;
  aspectRatio: VideoAspectRatio;
  generateAudio: boolean;
  seed?: number;
  attachments?: MediaAttachment[];
};

export type SubmitVideoResult = {
  id: string;
  pollingUrl?: string;
  status: VideoJobStatus;
};

export async function submitVideoGeneration(
  apiKey: string,
  params: SubmitVideoParams
): Promise<SubmitVideoResult> {
  const body: Record<string, unknown> = {
    model: params.model,
    prompt: params.prompt,
    resolution: params.resolution,
    duration: params.duration,
    aspect_ratio: params.aspectRatio,
    generate_audio: params.generateAudio,
  };

  if (typeof params.seed === "number" && Number.isFinite(params.seed)) {
    body.seed = Math.trunc(params.seed);
  }

  const attachments = params.attachments ?? [];
  const frames = attachments.filter((a) => a.role === "first_frame" || a.role === "last_frame");
  const refs = attachments.filter((a) => a.role === "reference");

  // OpenRouter gives precedence to frame_images and some providers reject combining both.
  if (frames.length > 0) {
    const seen = new Set<string>();
    const frameImages = [];
    for (const f of frames) {
      if (seen.has(f.role)) continue;
      seen.add(f.role);
      frameImages.push({
        frame_type: f.role,
        image_url: { url: f.url },
      });
    }
    if (frameImages.length > 0) {
      body.frame_images = frameImages;
    }
  } else if (refs.length > 0) {
    body.input_references = refs.map((r) => ({
      type: "image_url",
      image_url: { url: r.url },
    }));
  }

  const res = await fetch(`${OPENROUTER_BASE}/videos`, {
    method: "POST",
    headers: buildHeaders(apiKey, true),
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = extractErrorMessage(json, `Erreur OpenRouter (${res.status})`);
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  const data = (json ?? {}) as { id?: string; polling_url?: string; status?: VideoJobStatus };
  if (!data.id) {
    throw new Error("Réponse OpenRouter invalide : identifiant de tâche manquant.");
  }

  return {
    id: data.id,
    pollingUrl: data.polling_url,
    status: data.status ?? "pending",
  };
}

export type PollVideoResult = {
  id: string;
  status: VideoJobStatus;
  unsigned_urls?: string[];
  error?: string;
  cost?: number;
};

export async function pollVideoJob(apiKey: string, jobId: string): Promise<{ statusCode: number; data: PollVideoResult }> {
  const res = await fetch(`${OPENROUTER_BASE}/videos/${encodeURIComponent(jobId)}`, {
    method: "GET",
    headers: buildHeaders(apiKey),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      statusCode: res.status,
      data: {
        id: jobId,
        status: "failed",
        error: extractErrorMessage(json, `Erreur de suivi (${res.status})`),
      },
    };
  }

  const obj = (json ?? {}) as Record<string, unknown>;
  const usage = obj.usage as Record<string, unknown> | undefined;
  const cost =
    typeof obj.cost === "number"
      ? obj.cost
      : typeof usage?.cost === "number"
        ? usage.cost
        : undefined;

  const rawError = obj.error ? extractErrorMessage(obj, "La génération a échoué.") : undefined;

  return {
    statusCode: 200,
    data: {
      id: typeof obj.id === "string" ? obj.id : jobId,
      status: (typeof obj.status === "string" ? obj.status : "processing") as VideoJobStatus,
      unsigned_urls: Array.isArray(obj.unsigned_urls) ? (obj.unsigned_urls as string[]) : undefined,
      error: rawError,
      cost,
    },
  };
}

export async function fetchVideoContentStream(
  apiKey: string,
  jobId: string,
  index = 0,
  rangeHeader?: string | null
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "HTTP-Referer": "https://makina.studio",
    "X-Title": "Makina Video",
  };
  if (rangeHeader) headers["Range"] = rangeHeader;

  return fetch(`${OPENROUTER_BASE}/videos/${encodeURIComponent(jobId)}/content?index=${index}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
}
