"use client";

import { Download, Play, RotateCcw, Trash2, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Button, MakinaLoader } from "@/components/ui";
import { apiUrl } from "@/lib/api-base";
import { useI18n } from "@/lib/i18n";
import { isJobActive, type VideoAspectRatio, type VideoJobRecord } from "@/lib/seedance";
import { cn } from "@/lib/utils";

function aspectBoxClass(ratio: VideoAspectRatio): string {
  switch (ratio) {
    case "9:16":
      return "aspect-[9/16] max-h-[360px] mx-auto";
    case "3:4":
      return "aspect-[3/4] max-h-[340px] mx-auto";
    case "1:1":
      return "aspect-square max-h-[320px] mx-auto";
    case "4:3":
      return "aspect-[4/3]";
    case "21:9":
      return "aspect-[21/9]";
    default:
      return "aspect-video";
  }
}

function ElapsedCounter({ since }: { since: number }) {
  const [sec, setSec] = useState(() => Math.max(0, Math.floor((Date.now() - since) / 1000)));
  useEffect(() => {
    const id = window.setInterval(() => {
      setSec(Math.max(0, Math.floor((Date.now() - since) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [since]);
  return <span className="font-mono text-[11px] text-muted-foreground">{sec}s</span>;
}

export function VideoGallery({
  jobs,
  onSelectJob,
  onReuseJob,
  onDeleteJob,
  onClearFailed,
}: {
  jobs: VideoJobRecord[];
  onSelectJob: (job: VideoJobRecord) => void;
  onReuseJob: (job: VideoJobRecord) => void;
  onDeleteJob: (id: string) => void;
  onClearFailed: () => void;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

  const hasFailed = jobs.some(
    (j) => j.status === "failed" || j.status === "cancelled" || j.status === "expired"
  );

  const visible = jobs.filter((job) => {
    if (filter === "active") return isJobActive(job.status);
    if (filter === "completed") return job.status === "completed";
    return true;
  });

  return (
    <section className="mx-auto min-h-dvh max-w-6xl px-4 pt-20 pb-36 sm:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-full border border-line bg-card/80 p-1 backdrop-blur-md">
          {(
            [
              ["all", t("gallery.all")],
              ["active", t("gallery.active")],
              ["completed", t("gallery.completed")],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition",
                filter === key
                  ? "bg-ink text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {hasFailed && (
          <Button variant="ghost" size="xs" onClick={onClearFailed}>
            {t("gallery.clearFailed")}
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((job) => {
          const active = isJobActive(job.status);
          const completed = job.status === "completed";
          const failed = !active && !completed;
          const videoUrl = apiUrl(`/api/videos/${encodeURIComponent(job.id)}/content`);

          return (
            <article
              key={job.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card/90 transition hover:border-line-strong"
            >
              <div className="relative grid min-h-[220px] place-items-center bg-paper-2/60 p-3">
                {active && (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <MakinaLoader size={46} />
                    <div className="flex items-center gap-2">
                      <Badge variant="sun">
                        {job.status === "pending" || job.status === "queued"
                          ? t("gallery.statusPending")
                          : t("gallery.statusProcessing")}
                      </Badge>
                      <ElapsedCounter since={job.createdAt} />
                    </div>
                  </div>
                )}

                {completed && (
                  <div
                    onClick={() => onSelectJob(job)}
                    className={cn(
                      "relative w-full cursor-pointer overflow-hidden rounded-2xl bg-black",
                      aspectBoxClass(job.aspectRatio)
                    )}
                  >
                    <video
                      src={videoUrl}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onMouseEnter={(e) => {
                        void e.currentTarget.play().catch(() => {});
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.pause();
                      }}
                      className="size-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/20 opacity-0 transition group-hover:opacity-100">
                      <span className="grid size-11 place-items-center rounded-full bg-sun text-white shadow-lg">
                        <Play className="ml-0.5 size-5 fill-current" />
                      </span>
                    </div>
                  </div>
                )}

                {failed && (
                  <div className="flex max-w-xs flex-col items-center gap-2.5 px-3 py-8 text-center">
                    <Badge variant="destructive">{t("gallery.statusFailed")}</Badge>
                    <p className="line-clamp-3 text-xs text-muted-foreground">
                      {job.error || "Erreur inconnue."}
                    </p>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => onReuseJob(job)}
                    >
                      <RotateCcw className="size-3" />
                      {t("gallery.retry")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <p className="line-clamp-2 text-[13px] leading-snug text-foreground">
                  {job.prompt}
                </p>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground/85">{job.modelName}</span>
                    <span>·</span>
                    <span className="font-mono">{job.resolution}</span>
                    <span>·</span>
                    <span className="font-mono">{job.duration}s</span>
                    {job.generateAudio ? (
                      <Volume2 className="size-3 text-sun-ink" />
                    ) : (
                      <VolumeX className="size-3" />
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {completed && (
                      <a
                        href={`${videoUrl}?download=1`}
                        download
                        title={t("gallery.download")}
                        aria-label={t("gallery.download")}
                        className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-sand-2 hover:text-foreground"
                      >
                        <Download className="size-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onReuseJob(job)}
                      title={t("gallery.reuse")}
                      aria-label={t("gallery.reuse")}
                      className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition hover:bg-sand-2 hover:text-foreground"
                    >
                      <RotateCcw className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job.id)}
                      title={t("gallery.delete")}
                      aria-label={t("gallery.delete")}
                      className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition hover:bg-danger-tint/60 hover:text-danger"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
