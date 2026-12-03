"use client";

import { RefreshCw } from "lucide-react";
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
  ErrorNote,
  Input,
} from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import type { OpenRouterKeyInfo } from "@/lib/seedance";

export function KeyInfoDialog({
  open,
  onOpenChange,
  keyInfo,
  onRefresh,
  onUpdateKey,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  keyInfo: OpenRouterKeyInfo | null;
  onRefresh: () => Promise<void>;
  onUpdateKey: (apiKey: string) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => void;
}) {
  const { t } = useI18n();
  const [refreshing, setRefreshing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [nextKey, setNextKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }

  async function saveKey(e: React.FormEvent) {
    e.preventDefault();
    if (!nextKey.trim()) return;
    setSaving(true);
    setError("");
    const res = await onUpdateKey(nextKey.trim());
    setSaving(false);
    if (!res.ok) {
      setError(res.error || "Clé invalide.");
      return;
    }
    setNextKey("");
    setSwitching(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("key.title")}</DialogTitle>
          <DialogDescription>{t("key.subtitle")}</DialogDescription>
        </DialogHeader>

        {keyInfo && (
          <div className="grid gap-2.5 rounded-2xl border border-line bg-paper-2 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("key.label")}</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {keyInfo.label || "sk-or-v1-..."}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("key.usage")}</span>
              <span className="font-mono font-semibold">${(keyInfo.usage ?? 0).toFixed(4)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("key.remaining")}</span>
              <span className="font-mono font-semibold text-leaf">
                {keyInfo.limit_remaining != null
                  ? `$${keyInfo.limit_remaining.toFixed(4)}`
                  : t("header.unlimited")}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("key.tier")}</span>
              <Badge variant={keyInfo.is_free_tier ? "neutral" : "sun"}>
                {keyInfo.is_free_tier ? t("key.freeTier") : t("key.paidTier")}
              </Badge>
            </div>
          </div>
        )}

        {switching && (
          <form onSubmit={saveKey} className="grid gap-3">
            <Input
              type="password"
              value={nextKey}
              onChange={(e) => setNextKey(e.target.value)}
              placeholder="sk-or-v1-..."
              className="font-mono text-sm"
              autoFocus
            />
            <ErrorNote>{error}</ErrorNote>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setSwitching(false)}>
                {t("key.cancel")}
              </Button>
              <Button type="submit" size="sm" loading={saving} className="bg-sun text-white hover:bg-brick">
                {t("key.saveNew")}
              </Button>
            </div>
          </form>
        )}

        <DialogFooter>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void refresh()} disabled={refreshing}>
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {t("key.refresh")}
            </Button>
            {!switching && (
              <Button variant="secondary" size="sm" onClick={() => setSwitching(true)}>
                {t("key.change")}
              </Button>
            )}
          </div>
          <Button variant="destructive" size="sm" onClick={onSignOut}>
            {t("key.signOut")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
