"use client";

import { ArrowRight, ImagePlus, Link2, Plus, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Input, MakinaLoader } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import type {
  AttachmentRole,
  MediaAttachment,
  SeedanceModel,
  VideoGenerationSettings,
} from "@/lib/seedance";
import { cn } from "@/lib/utils";
import { AspectIcon, SettingsPopover } from "./SettingsPopover";

export async function fileToCompactDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire le fichier."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format d'image non supporté."));
      img.onload = () => {
        const maxSide = 1536;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PromptComposer({
  prompt,
  onPromptChange,
  settings,
  onSettingsChange,
  models,
  attachments,
  onAttachmentsChange,
  submitting,
  error,
  onSubmit,
}: {
  prompt: string;
  onPromptChange: (value: string) => void;
  settings: VideoGenerationSettings;
  onSettingsChange: (next: VideoGenerationSettings) => void;
  models: SeedanceModel[];
  attachments: MediaAttachment[];
  onAttachmentsChange: (next: MediaAttachment[]) => void;
  submitting: boolean;
  error: string;
  onSubmit: () => void;
}) {
  const { t } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [urlError, setUrlError] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setSettingsOpen(false);
        setAttachMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [prompt]);

  async function handleFileSelect(files: FileList | null) {
    if (!files || files.length === 0) return;
    const slotsLeft = 4 - attachments.length;
    if (slotsLeft <= 0) return;

    const picked = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, slotsLeft);

    const hasFirst = attachments.some((a) => a.role === "first_frame");
    const hasLast = attachments.some((a) => a.role === "last_frame");

    const nextItems: MediaAttachment[] = [];
    for (let i = 0; i < picked.length; i++) {
      const file = picked[i];
      try {
        const dataUrl = await fileToCompactDataUrl(file);
        let role: AttachmentRole = "reference";
        if (!hasFirst && !nextItems.some((a) => a.role === "first_frame")) {
          role = "first_frame";
        } else if (!hasLast && !nextItems.some((a) => a.role === "last_frame")) {
          role = "last_frame";
        }
        nextItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          url: dataUrl,
          role,
          source: "upload",
        });
      } catch {
        // Ignore unreadable image
      }
    }

    if (nextItems.length > 0) {
      onAttachmentsChange([...attachments, ...nextItems]);
    }
    setAttachMenuOpen(false);
  }

  function handleAddUrl(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = urlDraft.trim();
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      setUrlError(t("composer.urlInvalid"));
      return;
    }
    if (attachments.length >= 4) {
      setUrlError(t("composer.maxAttachments"));
      return;
    }

    const hasFirst = attachments.some((a) => a.role === "first_frame");
    const role: AttachmentRole = hasFirst ? "reference" : "first_frame";

    let label = "image";
    try {
      const parsed = new URL(cleaned);
      label = parsed.pathname.split("/").pop() || parsed.hostname;
    } catch {}

    onAttachmentsChange([
      ...attachments,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: label,
        url: cleaned,
        role,
        source: "url",
      },
    ]);
    setUrlDraft("");
    setUrlError("");
    setUrlMode(false);
    setAttachMenuOpen(false);
  }

  function setRole(id: string, role: AttachmentRole) {
    onAttachmentsChange(
      attachments.map((item) => {
        if (item.id === id) return { ...item, role };
        if (role !== "reference" && item.role === role) {
          return { ...item, role: "reference" };
        }
        return item;
      })
    );
  }

  function removeAttachment(id: string) {
    onAttachmentsChange(attachments.filter((item) => item.id !== id));
  }

  const hasFrames = attachments.some((a) => a.role === "first_frame" || a.role === "last_frame");
  const hasRefs = attachments.some((a) => a.role === "reference");
  const canSubmit = prompt.trim().length > 0 && !submitting;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-4 sm:px-6 sm:pb-6">
      <div ref={containerRef} className="pointer-events-auto relative mx-auto max-w-3xl">
        {/* Popovers anchored above the composer */}
        {settingsOpen && (
          <div className="absolute right-0 bottom-full z-40 mb-3">
            <SettingsPopover
              models={models}
              settings={settings}
              onChange={onSettingsChange}
            />
          </div>
        )}

        {attachMenuOpen && (
          <div className="absolute bottom-full left-0 z-40 mb-3 w-[min(90vw,320px)] rounded-2xl border border-line-strong/70 bg-popover p-2.5 text-popover-foreground shadow-2xl">
            {!urlMode ? (
              <div className="grid gap-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachments.length >= 4}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-foreground transition hover:bg-sand-2 disabled:opacity-40"
                >
                  <ImagePlus className="size-4 text-sun-ink" />
                  <span>{t("composer.uploadImage")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrlMode(true);
                    setUrlError("");
                  }}
                  disabled={attachments.length >= 4}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-foreground transition hover:bg-sand-2 disabled:opacity-40"
                >
                  <Link2 className="size-4 text-sun-ink" />
                  <span>{t("composer.addUrl")}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddUrl} className="grid gap-2 p-1">
                <Input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder={t("composer.urlPlaceholder")}
                  className="h-9 rounded-xl text-xs"
                  autoFocus
                />
                {urlError && <p className="text-[11px] text-destructive">{urlError}</p>}
                <div className="flex justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setUrlMode(false)}
                  >
                    {t("key.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    size="xs"
                    className="bg-sun text-white hover:bg-brick"
                  >
                    {t("composer.urlAdd")}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void handleFileSelect(e.target.files);
            e.target.value = "";
          }}
        />

        {error && (
          <div className="mb-2.5 rounded-2xl border border-destructive/35 bg-danger-tint/85 px-4 py-2 text-xs font-medium text-destructive backdrop-blur-md">
            {error}
          </div>
        )}

        {/* Main pill container matching wireframe */}
        <div className="rounded-[28px] border border-line-strong/60 bg-card/95 p-2 shadow-[0_18px_50px_-14px_rgba(0,0,0,0.55)] backdrop-blur-md transition focus-within:border-line-strong">
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-col gap-1.5 px-2 pt-1">
              <div className="flex flex-wrap gap-2">
                {attachments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-2xl border border-line bg-sand-2/80 p-1.5 pr-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.name}
                      className="size-10 rounded-xl object-cover"
                    />
                    <div className="grid gap-1">
                      <span className="max-w-28 truncate text-[11px] font-semibold text-foreground">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1">
                        {(
                          [
                            ["first_frame", t("composer.roleFirst")],
                            ["last_frame", t("composer.roleLast")],
                            ["reference", t("composer.roleRef")],
                          ] as const
                        ).map(([roleKey, roleLabel]) => (
                          <button
                            key={roleKey}
                            type="button"
                            onClick={() => setRole(item.id, roleKey)}
                            className={cn(
                              "cursor-pointer rounded-full px-1.5 py-0.5 text-[10px] font-semibold transition",
                              item.role === roleKey
                                ? "bg-sun text-white"
                                : "bg-card text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {roleLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(item.id)}
                      aria-label="Retirer"
                      className="grid size-5 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-sand hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
              {hasFrames && hasRefs && (
                <p className="text-[11px] text-muted-foreground">{t("composer.frameConflictHint")}</p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* + button */}
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setAttachMenuOpen((v) => !v);
              }}
              aria-label={t("composer.attachTitle")}
              title={t("composer.attachTitle")}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-sand-2 text-foreground transition hover:bg-sand"
            >
              <Plus className="size-4" />
            </button>

            {/* Prompt input */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (canSubmit) onSubmit();
                }
              }}
              placeholder={t("composer.placeholder")}
              className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm leading-snug text-foreground placeholder:text-muted-foreground focus:outline-none"
            />

            {/* Spec summary pill */}
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setSettingsOpen((v) => !v);
              }}
              className={cn(
                "hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition sm:inline-flex",
                settingsOpen
                  ? "border-sun/45 bg-sun-tint text-sun-ink"
                  : "border-line/70 bg-sand-2 text-foreground hover:bg-sand"
              )}
            >
              <span>
                {t("composer.modeVideo")} · {settings.resolution} · {settings.duration} s
              </span>
              <AspectIcon ratio={settings.aspectRatio} className="text-muted-foreground" />
              <span className="font-mono text-[11px]">x{settings.count}</span>
            </button>

            {/* Compact mobile spec pill */}
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setSettingsOpen((v) => !v);
              }}
              className={cn(
                "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition sm:hidden",
                settingsOpen
                  ? "border-sun/45 bg-sun-tint text-sun-ink"
                  : "border-line/70 bg-sand-2 text-foreground hover:bg-sand"
              )}
            >
              <span>{settings.resolution}</span>
              <AspectIcon ratio={settings.aspectRatio} className="text-muted-foreground" />
            </button>

            {/* Audio toggle capsule (matching wireframe) */}
            <button
              type="button"
              role="switch"
              aria-checked={settings.generateAudio}
              aria-label={settings.generateAudio ? t("composer.audioOn") : t("composer.audioOff")}
              title={settings.generateAudio ? t("composer.audioOn") : t("composer.audioOff")}
              onClick={() =>
                onSettingsChange({ ...settings, generateAudio: !settings.generateAudio })
              }
              className={cn(
                "relative inline-flex h-9 w-[60px] shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors",
                settings.generateAudio
                  ? "border-sun/45 bg-sun-tint text-sun-ink"
                  : "border-line/80 bg-sand-2 text-muted-foreground hover:border-line-strong"
              )}
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full transition-transform duration-200",
                  settings.generateAudio
                    ? "translate-x-6 bg-sun text-white"
                    : "translate-x-0 bg-sand text-foreground"
                )}
              >
                {settings.generateAudio ? (
                  <Volume2 className="size-3.5" />
                ) : (
                  <VolumeX className="size-3.5" />
                )}
              </span>
            </button>

            {/* Submit circle */}
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              aria-label={t("composer.send")}
              title={t("composer.send")}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full transition",
                canSubmit
                  ? "cursor-pointer bg-sun text-white hover:bg-brick"
                  : "cursor-not-allowed bg-sand-2 text-muted-foreground opacity-60"
              )}
            >
              {submitting ? <MakinaLoader compact size={16} /> : <ArrowRight className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
