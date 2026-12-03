export type VideoAspectRatio = "9:16" | "16:9" | "1:1" | "4:3" | "3:4" | "21:9";
export type VideoResolution = "480p" | "720p" | "1080p" | "4K";
export type AttachmentRole = "first_frame" | "last_frame" | "reference";

export type MediaAttachment = {
  id: string;
  name: string;
  url: string;
  role: AttachmentRole;
  source: "upload" | "url";
};

export type VideoGenerationSettings = {
  model: string;
  resolution: VideoResolution;
  duration: number;
  aspectRatio: VideoAspectRatio;
  count: number;
  generateAudio: boolean;
  seed?: number;
};

export type SeedanceModel = {
  id: string;
  canonicalSlug?: string;
  name: string;
  shortName: string;
  description: string;
  tag: string;
  supportedResolutions: VideoResolution[];
  supportedDurations: number[];
  supportedAspectRatios: VideoAspectRatio[];
  supportsAudio: boolean;
  pricingSkus?: Record<string, string>;
};

export type VideoJobStatus =
  | "pending"
  | "processing"
  | "in_progress"
  | "queued"
  | "completed"
  | "failed"
  | "cancelled"
  | "expired";

export type VideoJobRecord = {
  id: string;
  prompt: string;
  model: string;
  modelName: string;
  resolution: VideoResolution;
  duration: number;
  aspectRatio: VideoAspectRatio;
  generateAudio: boolean;
  seed?: number;
  status: VideoJobStatus;
  createdAt: number;
  completedAt?: number;
  error?: string;
  cost?: number;
  attachmentPreviews?: Array<{ name: string; role: AttachmentRole }>;
};

export type OpenRouterKeyInfo = {
  label?: string;
  limit: number | null;
  limit_reset: string | null;
  limit_remaining: number | null;
  usage: number;
  usage_daily?: number;
  usage_weekly?: number;
  usage_monthly?: number;
  is_free_tier?: boolean;
};

export const DEFAULT_VIDEO_SETTINGS: VideoGenerationSettings = {
  model: "bytedance/seedance-2.5-flash",
  resolution: "720p",
  duration: 7,
  aspectRatio: "9:16",
  count: 1,
  generateAudio: false,
};

const ALL_RATIOS: VideoAspectRatio[] = ["9:16", "16:9", "1:1", "4:3", "3:4", "21:9"];

export const CURATED_SEEDANCE_MODELS: SeedanceModel[] = [
  {
    id: "bytedance/seedance-2.5-flash",
    name: "ByteDance: Seedance 2.5 Flash",
    shortName: "Seedance 2.5 Flash",
    description:
      "Génération rapide et économique avec contrôle première/dernière image, références multimodales et audio natif.",
    tag: "Rapide",
    supportedResolutions: ["480p", "720p", "1080p"],
    supportedDurations: [4, 5, 7, 10, 12, 15],
    supportedAspectRatios: ALL_RATIOS,
    supportsAudio: true,
  },
  {
    id: "bytedance/seedance-2.5",
    name: "ByteDance: Seedance 2.5",
    shortName: "Seedance 2.5",
    description:
      "Modèle phare pour la narration, la cohérence des personnages, le contrôle de début/fin et l'audio synchronisé.",
    tag: "Cinéma",
    supportedResolutions: ["480p", "720p", "1080p"],
    supportedDurations: [4, 5, 7, 10, 12, 15],
    supportedAspectRatios: ALL_RATIOS,
    supportsAudio: true,
  },
  {
    id: "bytedance/seedance-2.0",
    name: "ByteDance: Seedance 2.0",
    shortName: "Seedance 2.0",
    description:
      "Haute fidélité visuelle avec prise en charge jusqu'à 4K et cohérence multi-références.",
    tag: "4K / Pro",
    supportedResolutions: ["480p", "720p", "1080p", "4K"],
    supportedDurations: [4, 5, 7, 10, 12],
    supportedAspectRatios: ALL_RATIOS,
    supportsAudio: true,
  },
  {
    id: "bytedance/seedance-2.0-fast",
    name: "ByteDance: Seedance 2.0 Fast",
    shortName: "Seedance 2.0 Fast",
    description:
      "Itérations rapides avec contrôle des images clés et références visuelles à coût réduit.",
    tag: "Équilibré",
    supportedResolutions: ["480p", "720p", "1080p"],
    supportedDurations: [4, 5, 7, 10, 12],
    supportedAspectRatios: ALL_RATIOS,
    supportsAudio: true,
  },
  {
    id: "bytedance/seedance-2.0-mini",
    name: "ByteDance: Seedance 2.0 Mini",
    shortName: "Seedance 2.0 Mini",
    description:
      "Format léger idéal pour tester des prompts et des storyboards à très faible coût.",
    tag: "Économique",
    supportedResolutions: ["480p", "720p"],
    supportedDurations: [4, 5, 7, 10],
    supportedAspectRatios: ALL_RATIOS,
    supportsAudio: true,
  },
];

type RawOpenRouterModel = {
  id: string;
  canonical_slug?: string;
  name?: string;
  description?: string;
  supported_resolutions?: string[] | null;
  supported_aspect_ratios?: string[] | null;
  supported_durations?: number[] | null;
  generate_audio?: boolean | null;
  pricing_skus?: Record<string, string> | null;
};

export function mergeSeedanceModels(rawModels?: RawOpenRouterModel[] | null): SeedanceModel[] {
  if (!Array.isArray(rawModels) || rawModels.length === 0) {
    return CURATED_SEEDANCE_MODELS;
  }

  const byId = new Map<string, RawOpenRouterModel>();
  for (const m of rawModels) {
    if (m?.id && m.id.toLowerCase().includes("seedance")) {
      byId.set(m.id, m);
    }
  }

  if (byId.size === 0) return CURATED_SEEDANCE_MODELS;

  const curatedIds = new Set(CURATED_SEEDANCE_MODELS.map((m) => m.id));
  const merged: SeedanceModel[] = [];

  for (const base of CURATED_SEEDANCE_MODELS) {
    const live = byId.get(base.id);
    if (!live) {
      merged.push(base);
      continue;
    }
    merged.push({
      ...base,
      canonicalSlug: live.canonical_slug,
      name: live.name || base.name,
      description: base.description,
      supportedResolutions:
        Array.isArray(live.supported_resolutions) && live.supported_resolutions.length > 0
          ? (live.supported_resolutions as VideoResolution[])
          : base.supportedResolutions,
      supportedDurations:
        Array.isArray(live.supported_durations) && live.supported_durations.length > 0
          ? live.supported_durations.filter((d) => d > 0)
          : base.supportedDurations,
      supportedAspectRatios:
        Array.isArray(live.supported_aspect_ratios) && live.supported_aspect_ratios.length > 0
          ? (live.supported_aspect_ratios as VideoAspectRatio[])
          : base.supportedAspectRatios,
      supportsAudio: live.generate_audio ?? base.supportsAudio,
      pricingSkus: live.pricing_skus ?? undefined,
    });
  }

  for (const [id, live] of byId.entries()) {
    if (curatedIds.has(id)) continue;
    merged.push({
      id,
      canonicalSlug: live.canonical_slug,
      name: live.name || id,
      shortName: (live.name || id).replace(/^ByteDance:\s*/i, ""),
      description: live.description || "Modèle vidéo Seedance via OpenRouter.",
      tag: "Seedance",
      supportedResolutions:
        Array.isArray(live.supported_resolutions) && live.supported_resolutions.length > 0
          ? (live.supported_resolutions as VideoResolution[])
          : ["480p", "720p", "1080p"],
      supportedDurations:
        Array.isArray(live.supported_durations) && live.supported_durations.length > 0
          ? live.supported_durations.filter((d) => d > 0)
          : [4, 5, 7, 10],
      supportedAspectRatios:
        Array.isArray(live.supported_aspect_ratios) && live.supported_aspect_ratios.length > 0
          ? (live.supported_aspect_ratios as VideoAspectRatio[])
          : ALL_RATIOS,
      supportsAudio: live.generate_audio ?? true,
      pricingSkus: live.pricing_skus ?? undefined,
    });
  }

  return merged;
}

export function isJobActive(status: VideoJobStatus): boolean {
  return status === "pending" || status === "processing" || status === "in_progress" || status === "queued";
}
