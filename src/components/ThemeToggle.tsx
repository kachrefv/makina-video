"use client";

import { Moon, Sun } from "lucide-react";
import { COLOR_MODE_KEY } from "@/lib/color-mode";
import { useI18n } from "@/lib/i18n";

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try {
      localStorage.setItem(COLOR_MODE_KEY, dark ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("theme.toggleAria")}
      title={t("theme.toggleTitle")}
      className={className}
    >
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
    </button>
  );
}
