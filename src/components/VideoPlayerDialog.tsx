"use client";

import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui";
import { apiUrl } from "@/lib/api-base";
import { useI18n } from "@/lib/i18n";
import type { VideoJobRecord } from "@/lib/seedance";

export function VideoPlayerDialog({
  job,
  open,
  onOpenChange,
  onReuse,
}: {
  job: VideoJobRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReuse: (job: VideoJobRecord) => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  if (!job) return null;
  const videoUrl = apiUrl(`/api/videos/${encodeURIComponent(job.id)}/content`);

  async function copyPrompt() {
    if (!job) return;
    try {
      await navigator.clipboard.writeText(job.prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{job.modelName}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="neutral">{job.resolution}</Badge>
            <Badge variant="neutral">{job.duration} s</Badge>
            <Badge variant="neutral">{job.aspectRatio}</Badge>
            <Badge variant={job.generateAudio ? "sun" : "neutral"}>
              {job.generateAudio ? t("composer.audioOn") : t("composer.audioOff")}
            </Badge>
            {typeof job.cost === "number" && (
              <Badge variant="leaf">${job.cost.toFixed(4)}</Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-2xl bg-black">
          <video
            key={job.id}
            src={videoUrl}
            controls
            autoPlay
            loop
            playsInline
            className="mx-auto max-h-[60dvh] w-full object-contain"
          />
        </div>

        <div className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-paper-2 p-3.5">
          <p className="text-sm leading-relaxed text-foreground">{job.prompt}</p>
          <Button variant="ghost" size="icon-sm" onClick={() => void copyPrompt()} title={t("gallery.copyPrompt")}>
            {copied ? <Check className="size-4 text-leaf" /> : <Copy className="size-4" />}
          </Button>
        </div>

        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => {
              onReuse(job);
              onOpenChange(false);
            }}
          >
            <RotateCcw className="size-4" />
            {t("gallery.reuse")}
          </Button>
          <Button asChild className="bg-sun text-white hover:bg-brick">
            <a href={`${videoUrl}?download=1`} download>
              <Download className="size-4" />
              {t("gallery.download")}
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
