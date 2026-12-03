"use client";

import { KeyRound, LogOut } from "lucide-react";
import { Logo, MakinaLoader } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/lib/i18n";
import type { OpenRouterKeyInfo } from "@/lib/seedance";

export function VideoHeader({
  keyInfo,
  activeCount,
  onOpenKeyDialog,
  onSignOut,
}: {
  keyInfo: OpenRouterKeyInfo | null;
  activeCount: number;
  onOpenKeyDialog: () => void;
  onSignOut: () => void;
}) {
  const { locale, setLocale, t } = useI18n();

  const balanceLabel =
    keyInfo?.limit_remaining != null
      ? `$${keyInfo.limit_remaining.toFixed(2)}`
      : keyInfo
        ? t("header.unlimited")
        : "OpenRouter";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3.5 sm:px-6">
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-line/70 bg-card/80 px-2.5 py-1.5 backdrop-blur-md">
        <Logo size={28} />
        <span className="font-display text-[15px] font-bold tracking-tight text-foreground">
          makina
        </span>
        <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-3">
          {t("brand.video")}
        </span>
      </div>

      <div className="pointer-events-auto flex items-center gap-1.5">
        {activeCount > 0 && (
          <div className="inline-flex h-9 items-center gap-2 rounded-full border border-sun/30 bg-sun-tint px-3 text-xs font-semibold text-sun-ink backdrop-blur-md">
            <MakinaLoader compact size={14} />
            <span>{t("header.activeJobs", { count: activeCount })}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenKeyDialog}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line/70 bg-card/85 px-3 text-xs font-semibold text-foreground backdrop-blur-md transition hover:bg-sand-2"
          title={t("key.title")}
        >
          <KeyRound className="size-3.5 text-sun-ink" />
          <span className="font-mono">{balanceLabel}</span>
        </button>

        <div className="flex items-center gap-0.5 rounded-full border border-line/70 bg-card/85 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            aria-label={t("lang.toggleAria")}
            className="grid h-7 cursor-pointer place-items-center rounded-full px-2 text-[11px] font-bold uppercase text-muted-foreground transition hover:bg-sand-2 hover:text-foreground"
          >
            {locale.toUpperCase()}
          </button>
          <ThemeToggle className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition hover:bg-sand-2 hover:text-foreground" />
          <button
            type="button"
            onClick={onSignOut}
            aria-label={t("header.signOut")}
            title={t("header.signOut")}
            className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition hover:bg-danger-tint/70 hover:text-danger"
          >
            <LogOut className="size-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
