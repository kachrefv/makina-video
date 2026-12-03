"use client";

import { Check, Sparkles } from "lucide-react";
import { Badge, Input } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import type {
  SeedanceModel,
  VideoAspectRatio,
  VideoGenerationSettings,
  VideoResolution,
} from "@/lib/seedance";
import { cn } from "@/lib/utils";

export function AspectIcon({ ratio, className }: { ratio: VideoAspectRatio; className?: string }) {
  const dims: Record<VideoAspectRatio, { w: number; h: number }> = {
    "9:16": { w: 8, h: 13 },
    "16:9": { w: 14, h: 8 },
    "1:1": { w: 11, h: 11 },
    "4:3": { w: 12, h: 9 },
    "3:4": { w: 9, h: 12 },
    "21:9": { w: 15, h: 7 },
  };
  const { w, h } = dims[ratio] ?? { w: 8, h: 13 };
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex size-4 items-center justify-center", className)}
    >
      <span
        className="rounded-[2.5px] border-[1.4px] border-current"
        style={{ width: w, height: h }}
      />
    </span>
  );
}

export function SettingsPopover({
  models,
  settings,
  onChange,
}: {
  models: SeedanceModel[];
  settings: VideoGenerationSettings;
  onChange: (next: VideoGenerationSettings) => void;
}) {
  const { t } = useI18n();
  const activeModel =
    models.find((m) => m.id === settings.model) ?? models[0];

  function selectModel(model: SeedanceModel) {
    const resolution: VideoResolution = model.supportedResolutions.includes(settings.resolution)
      ? settings.resolution
      : model.supportedResolutions.includes("720p")
        ? "720p"
        : model.supportedResolutions[0];

    const duration = model.supportedDurations.includes(settings.duration)
      ? settings.duration
      : model.supportedDurations[0];

    const aspectRatio: VideoAspectRatio = model.supportedAspectRatios.includes(settings.aspectRatio)
      ? settings.aspectRatio
      : model.supportedAspectRatios[0];

    onChange({
      ...settings,
      model: model.id,
      resolution,
      duration,
      aspectRatio,
    });
  }

  return (
    <div className="w-[min(92vw,440px)] rounded-3xl border border-line-strong/70 bg-popover p-4 text-popover-foreground shadow-2xl">
      <div className="grid gap-4 max-h-[65dvh] overflow-y-auto pr-1 thin-scroll">
        {/* Models */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="eyebrow text-muted-foreground">{t("settings.model")}</span>
            <Sparkles className="size-3.5 text-sun-ink" />
          </div>
          <div className="grid gap-1.5">
            {models.map((m) => {
              const selected = m.id === settings.model;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectModel(m)}
                  className={cn(
                    "flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left transition",
                    selected
                      ? "border-sun/45 bg-sun-tint/60"
                      : "border-transparent bg-sand-2/70 hover:bg-sand"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-bold text-foreground">
                        {m.shortName}
                      </span>
                      <Badge variant={selected ? "sun" : "neutral"}>{m.tag}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {m.description}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                      selected
                        ? "border-sun bg-sun text-white"
                        : "border-line-strong text-transparent"
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspect Ratio */}
        <div>
          <span className="eyebrow mb-2 block text-muted-foreground">
            {t("settings.aspectRatio")}
          </span>
          <div className="grid grid-cols-6 gap-1.5">
            {(activeModel?.supportedAspectRatios ?? ["9:16", "16:9", "1:1", "4:3", "3:4", "21:9"]).map(
              (ratio) => {
                const active = settings.aspectRatio === ratio;
                return (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => onChange({ ...settings, aspectRatio: ratio })}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition",
                      active
                        ? "border-sun/50 bg-sun-tint text-sun-ink"
                        : "border-line bg-sand-2/70 text-muted-foreground hover:bg-sand hover:text-foreground"
                    )}
                  >
                    <AspectIcon ratio={ratio} />
                    <span className="font-mono text-[10px]">{ratio}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Resolution & Duration */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="eyebrow mb-2 block text-muted-foreground">
              {t("settings.resolution")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(activeModel?.supportedResolutions ?? ["480p", "720p", "1080p"]).map((res) => {
                const active = settings.resolution === res;
                return (
                  <button
                    key={res}
                    type="button"
                    onClick={() => onChange({ ...settings, resolution: res })}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition",
                      active
                        ? "border-sun/50 bg-sun-tint text-sun-ink"
                        : "border-line bg-sand-2/70 text-muted-foreground hover:bg-sand hover:text-foreground"
                    )}
                  >
                    {res}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="eyebrow mb-2 block text-muted-foreground">
              {t("settings.duration")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(activeModel?.supportedDurations ?? [4, 5, 7, 10, 12, 15]).map((sec) => {
                const active = settings.duration === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onChange({ ...settings, duration: sec })}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-1 font-mono text-xs font-semibold transition",
                      active
                        ? "border-sun/50 bg-sun-tint text-sun-ink"
                        : "border-line bg-sand-2/70 text-muted-foreground hover:bg-sand hover:text-foreground"
                    )}
                  >
                    {sec} s
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Variants & Seed */}
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <div>
            <span className="eyebrow mb-2 block text-muted-foreground">
              {t("settings.count")}
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((n) => {
                const active = settings.count === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onChange({ ...settings, count: n })}
                    className={cn(
                      "flex-1 cursor-pointer rounded-full border py-1 font-mono text-xs font-bold transition",
                      active
                        ? "border-sun/50 bg-sun-tint text-sun-ink"
                        : "border-line bg-sand-2/70 text-muted-foreground hover:bg-sand hover:text-foreground"
                    )}
                  >
                    x{n}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="eyebrow mb-2 block text-muted-foreground">
              {t("settings.seed")}
            </span>
            <Input
              type="number"
              inputMode="numeric"
              value={settings.seed ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                onChange({
                  ...settings,
                  seed: v === "" ? undefined : Number(v),
                });
              }}
              placeholder={t("settings.seedPlaceholder")}
              className="h-8 rounded-xl px-2.5 font-mono text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
