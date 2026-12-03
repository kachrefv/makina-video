"use client";

import { Eye, EyeOff, Film, ImagePlus, KeyRound, Sparkles, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button, ErrorNote, Field, Input, Logo } from "@/components/ui";
import { apiUrl } from "@/lib/api-base";
import { useI18n } from "@/lib/i18n";

export default function LoginPage() {
  const { locale, setLocale, t } = useI18n();
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch(apiUrl("/api/auth/session"), { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean }) => {
        if (d?.authenticated) router.replace("/");
      })
      .catch(() => {});
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (!trimmed) {
      setError(t("login.errEmpty"));
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(apiUrl("/api/auth/session"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setError(json?.error || "Jeton OpenRouter invalide.");
        setLoading(false);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Erreur réseau lors de la vérification du jeton.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh gap-4 bg-paper p-4 lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden rounded-[32px] border border-white/10 bg-[#050506] p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo size={34} />
          <span className="font-display text-xl font-bold tracking-tight">makina</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-white/85">
            {t("brand.video")}
          </span>
        </div>

        <div className="max-w-lg">
          <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight">
            {t("login.heroTitle1")}
            <span className="underline decoration-white/90 decoration-4 underline-offset-8">
              {t("login.heroTitleHighlight")}
            </span>
            {t("login.heroTitle2")}
          </h1>
          <p className="mt-5 text-[18px] leading-relaxed font-semibold text-white/75">
            {t("login.heroDesc")}
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-3 text-sm font-semibold text-white">
          {(
            [
              [Film, t("login.feature1")],
              [ImagePlus, t("login.feature2")],
              [Volume2, t("login.feature3")],
              [Sparkles, t("login.feature4")],
            ] as const
          ).map(([Icon, label], i) => (
            <li
              key={i}
              className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3"
            >
              <Icon className="size-4 shrink-0 text-[#FFB58C]" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="relative grid place-items-center rounded-[32px] bg-card p-8">
        <div className="absolute top-5 end-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            aria-label={t("lang.toggleAria")}
            className="grid h-10 cursor-pointer place-items-center rounded-full bg-paper-2 px-3.5 text-xs font-bold uppercase text-ink transition hover:bg-sand"
          >
            {locale.toUpperCase()}
          </button>
          <ThemeToggle className="grid size-10 cursor-pointer place-items-center rounded-full bg-paper-2 text-ink transition hover:bg-sand" />
        </div>

        <form onSubmit={submit} className="grid w-full max-w-sm gap-5">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Logo size={36} />
            <span className="font-display text-xl font-bold">makina</span>
            <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold uppercase text-ink-3">
              {t("brand.video")}
            </span>
          </div>

          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">{t("login.title")}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{t("login.subtitle")}</p>
          </div>

          <Field label={t("login.tokenLabel")} hint={t("login.tokenHint")}>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type={reveal ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={t("login.tokenPlaceholder")}
                autoComplete="off"
                spellCheck={false}
                className="pr-10 pl-10 font-mono text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setReveal((v) => !v)}
                className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-sand hover:text-foreground"
                aria-label="Afficher ou masquer la clé"
              >
                {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          <ErrorNote>{error}</ErrorNote>

          <Button
            type="submit"
            loading={loading}
            className="h-11 bg-sun text-white shadow-none hover:bg-brick"
          >
            {t("login.submit")}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            <a
              href="https://openrouter.ai/keys"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-sun-ink hover:underline"
            >
              {t("login.getKey")}
            </a>
          </p>
        </form>
      </section>
    </div>
  );
}
