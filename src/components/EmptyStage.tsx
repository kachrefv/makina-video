"use client";

import { useI18n } from "@/lib/i18n";

const STARTER_PROMPTS_FR = [
  "Travelling cinématographique au-dessus d'une mer de nuages au lever du soleil",
  "Portrait studio en gros plan avec éclairage chaud et mouvement lent de caméra",
  "Plan drone rapide sur une ruelle néon sous la pluie, reflets sur l'asphalte",
];

const STARTER_PROMPTS_EN = [
  "Cinematic drone shot gliding over a sea of clouds at sunrise",
  "Close-up studio portrait with warm key lighting and subtle camera push-in",
  "Fast tracking shot through a rain-slicked neon alley with reflections",
];

/** Crisp pixel-art flower emblem matching the wireframe's centered empty-state icon. */
function PixelFlowerEmblem() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="text-foreground/90"
    >
      {/* Top petals */}
      <rect x="6" y="1" width="6" height="1" fill="currentColor" />
      <rect x="5" y="2" width="1" height="1" fill="currentColor" />
      <rect x="12" y="2" width="1" height="1" fill="currentColor" />
      <rect x="7" y="2" width="1" height="2" fill="currentColor" />
      <rect x="10" y="2" width="1" height="2" fill="currentColor" />
      {/* Side petals */}
      <rect x="3" y="3" width="2" height="1" fill="currentColor" />
      <rect x="13" y="3" width="2" height="1" fill="currentColor" />
      <rect x="2" y="4" width="1" height="3" fill="currentColor" />
      <rect x="15" y="4" width="1" height="3" fill="currentColor" />
      <rect x="3" y="7" width="3" height="1" fill="currentColor" />
      <rect x="12" y="7" width="3" height="1" fill="currentColor" />
      {/* Center */}
      <rect x="7" y="4" width="4" height="1" fill="currentColor" />
      <rect x="6" y="5" width="1" height="2" fill="currentColor" />
      <rect x="11" y="5" width="1" height="2" fill="currentColor" />
      <rect x="8" y="5" width="2" height="2" fill="currentColor" />
      <rect x="7" y="7" width="4" height="1" fill="currentColor" />
      {/* Lower petals */}
      <rect x="3" y="8" width="1" height="2" fill="currentColor" />
      <rect x="14" y="8" width="1" height="2" fill="currentColor" />
      <rect x="4" y="10" width="2" height="1" fill="currentColor" />
      <rect x="12" y="10" width="2" height="1" fill="currentColor" />
      <rect x="6" y="9" width="1" height="2" fill="currentColor" />
      <rect x="11" y="9" width="1" height="2" fill="currentColor" />
      <rect x="7" y="11" width="4" height="1" fill="currentColor" />
      {/* Stem & leaves */}
      <rect x="8" y="12" width="2" height="5" fill="currentColor" />
      <rect x="4" y="13" width="3" height="1" fill="currentColor" />
      <rect x="5" y="14" width="3" height="1" fill="currentColor" />
      <rect x="11" y="13" width="3" height="1" fill="currentColor" />
      <rect x="10" y="14" width="3" height="1" fill="currentColor" />
    </svg>
  );
}

export function EmptyStage({ onPickPrompt }: { onPickPrompt: (prompt: string) => void }) {
  const { locale, t } = useI18n();
  const starters = locale === "fr" ? STARTER_PROMPTS_FR : STARTER_PROMPTS_EN;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 pb-28 text-center">
      <div className="flex max-w-xl flex-col items-center">
        <PixelFlowerEmblem />
        <h1 className="mt-5 font-display text-xl font-medium tracking-tight text-foreground/95 sm:text-[22px]">
          {t("empty.headline")}
        </h1>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {starters.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onPickPrompt(prompt)}
              className="max-w-xs cursor-pointer truncate rounded-full border border-line/80 bg-card/55 px-3.5 py-1.5 text-xs text-muted-foreground transition hover:border-line-strong hover:bg-card hover:text-foreground"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
