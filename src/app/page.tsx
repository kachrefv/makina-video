"use client";

import { ImagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EmptyStage } from "@/components/EmptyStage";
import { KeyInfoDialog } from "@/components/KeyInfoDialog";
import { fileToCompactDataUrl, PromptComposer } from "@/components/PromptComposer";
import { PageLoader } from "@/components/ui";
import { VideoGallery } from "@/components/VideoGallery";
import { VideoHeader } from "@/components/VideoHeader";
import { VideoPlayerDialog } from "@/components/VideoPlayerDialog";
import { apiUrl } from "@/lib/api-base";
import { useI18n } from "@/lib/i18n";
import { useVideoJobs } from "@/lib/jobs-store";
import {
  CURATED_SEEDANCE_MODELS,
  DEFAULT_VIDEO_SETTINGS,
  type AttachmentRole,
  type MediaAttachment,
  type OpenRouterKeyInfo,
  type SeedanceModel,
  type VideoGenerationSettings,
  type VideoJobRecord,
} from "@/lib/seedance";

export default function StudioPage() {
  const { t } = useI18n();
  const router = useRouter();

  const [sessionReady, setSessionReady] = useState(false);
  const [keyInfo, setKeyInfo] = useState<OpenRouterKeyInfo | null>(null);
  const [models, setModels] = useState<SeedanceModel[]>(CURATED_SEEDANCE_MODELS);

  const [prompt, setPrompt] = useState("");
  const [settings, setSettings] = useState<VideoGenerationSettings>(DEFAULT_VIDEO_SETTINGS);
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [dragging, setDragging] = useState(false);
  const [selectedJob, setSelectedJob] = useState<VideoJobRecord | null>(null);
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login/");
  }, [router]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/auth/session"), { cache: "no-store" });
      const data = (await res.json()) as {
        authenticated: boolean;
        keyInfo?: OpenRouterKeyInfo;
      };
      if (!data.authenticated) {
        router.replace("/login/");
        return;
      }
      setKeyInfo(data.keyInfo ?? null);
      setSessionReady(true);
    } catch {
      router.replace("/login/");
    }
  }, [router]);

  useEffect(() => {
    void refreshSession();
    void fetch(apiUrl("/api/models"))
      .then((r) => r.json())
      .then((d: { models?: SeedanceModel[] }) => {
        if (Array.isArray(d.models) && d.models.length > 0) {
          setModels(d.models);
        }
      })
      .catch(() => {});
  }, [refreshSession]);

  const { jobs, activeCount, addJobs, removeJob, clearFailed } = useVideoJobs(
    handleUnauthorized,
    refreshSession
  );

  async function handleSignOut() {
    await fetch(apiUrl("/api/auth/session"), { method: "DELETE" }).catch(() => {});
    router.replace("/login/");
    router.refresh();
  }

  async function handleUpdateKey(apiKey: string) {
    const res = await fetch(apiUrl("/api/auth/session"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey }),
    });
    const json = (await res.json().catch(() => null)) as {
      keyInfo?: OpenRouterKeyInfo;
      error?: string;
    } | null;
    if (!res.ok) {
      return { ok: false, error: json?.error || "Jeton refusé." };
    }
    setKeyInfo(json?.keyInfo ?? null);
    return { ok: true };
  }

  async function handleSubmit() {
    if (!prompt.trim() || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch(apiUrl("/api/videos"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          model: settings.model,
          resolution: settings.resolution,
          duration: settings.duration,
          aspectRatio: settings.aspectRatio,
          count: settings.count,
          generateAudio: settings.generateAudio,
          seed: settings.seed,
          attachments,
        }),
      });
      if (res.status === 401) {
        router.replace("/login/");
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        jobs?: VideoJobRecord[];
        error?: string;
      } | null;

      if (!res.ok || !data?.jobs?.length) {
        setSubmitError(data?.error || "Impossible de lancer la génération.");
        setSubmitting(false);
        return;
      }

      addJobs(data.jobs);
      setPrompt("");
      setAttachments([]);
    } catch {
      setSubmitError("Erreur réseau lors de l'envoi à OpenRouter.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReuseJob(job: VideoJobRecord) {
    setPrompt(job.prompt);
    setSettings({
      model: job.model,
      resolution: job.resolution,
      duration: job.duration,
      aspectRatio: job.aspectRatio,
      count: 1,
      generateAudio: job.generateAudio,
      seed: job.seed,
    });
  }

  async function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    const slotsLeft = 4 - attachments.length;
    if (slotsLeft <= 0) return;

    const hasFirst = attachments.some((a) => a.role === "first_frame");
    const hasLast = attachments.some((a) => a.role === "last_frame");
    const added: MediaAttachment[] = [];

    for (const file of files.slice(0, slotsLeft)) {
      try {
        const url = await fileToCompactDataUrl(file);
        let role: AttachmentRole = "reference";
        if (!hasFirst && !added.some((a) => a.role === "first_frame")) role = "first_frame";
        else if (!hasLast && !added.some((a) => a.role === "last_frame")) role = "last_frame";

        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          url,
          role,
          source: "upload",
        });
      } catch {}
    }

    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added]);
    }
  }

  if (!sessionReady) {
    return (
      <div className="video-stage grid h-dvh place-items-center">
        <PageLoader />
      </div>
    );
  }

  return (
    <div
      className="video-stage relative min-h-dvh w-full"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => void handleDrop(e)}
    >
      <VideoHeader
        keyInfo={keyInfo}
        activeCount={activeCount}
        onOpenKeyDialog={() => setKeyDialogOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      {jobs.length === 0 ? (
        <EmptyStage onPickPrompt={setPrompt} />
      ) : (
        <VideoGallery
          jobs={jobs}
          onSelectJob={setSelectedJob}
          onReuseJob={handleReuseJob}
          onDeleteJob={removeJob}
          onClearFailed={clearFailed}
        />
      )}

      <PromptComposer
        prompt={prompt}
        onPromptChange={setPrompt}
        settings={settings}
        onSettingsChange={setSettings}
        models={models}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        submitting={submitting}
        error={submitError}
        onSubmit={() => void handleSubmit()}
      />

      {dragging && (
        <div
          onDragLeave={() => setDragging(false)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6 backdrop-blur-sm"
        >
          <div className="flex max-w-md flex-col items-center gap-3 rounded-[32px] border-2 border-dashed border-sun bg-card/95 px-10 py-12 text-center shadow-2xl">
            <span className="grid size-14 place-items-center rounded-2xl bg-sun-tint text-sun-ink">
              <ImagePlus className="size-7" />
            </span>
            <p className="font-display text-lg font-bold text-foreground">
              {t("empty.dropTitle")}
            </p>
            <p className="text-xs text-muted-foreground">{t("empty.dropSub")}</p>
          </div>
        </div>
      )}

      <VideoPlayerDialog
        job={selectedJob}
        open={Boolean(selectedJob)}
        onOpenChange={(open) => {
          if (!open) setSelectedJob(null);
        }}
        onReuse={handleReuseJob}
      />

      <KeyInfoDialog
        open={keyDialogOpen}
        onOpenChange={setKeyDialogOpen}
        keyInfo={keyInfo}
        onRefresh={refreshSession}
        onUpdateKey={handleUpdateKey}
        onSignOut={() => void handleSignOut()}
      />
    </div>
  );
}
