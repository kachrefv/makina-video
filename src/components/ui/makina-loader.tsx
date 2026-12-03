import { cn } from "@/lib/utils";

export function MakinaLoader({ size = 48, compact, label = "Chargement", className }: { size?: number; compact?: boolean; label?: string; className?: string }) {
  return (
    <span role="status" aria-label={label} data-compact={compact || undefined} className={cn("mk-loader", className)} style={{ width: size, height: size }}>
      {!compact && <span className="mk-tile" aria-hidden="true" />}
      <svg className="mk-glyph" viewBox="0 0 120 120" aria-hidden="true">
        <path className="mk-stroke" d="M30 88 V36 L60 68 L90 36 V88" />
        <circle className="mk-dot" cx="92" cy="24" r="10" />
      </svg>
    </span>
  );
}

export function PageLoader({ label = "Chargement…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("pointer-events-none fixed inset-0 z-40 grid place-items-center", className)} aria-busy="true">
      <div className="mk-delayed flex flex-col items-center gap-5">
        <MakinaLoader size={96} label={label} />
        <span className="eyebrow text-[12px] text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
