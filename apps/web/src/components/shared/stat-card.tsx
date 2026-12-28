import type { LucideIcon } from "lucide-react";

export type StatCardTone = "neutral" | "teal" | "amber" | "emerald" | "red";

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: LucideIcon;
  tone?: StatCardTone;
}

const TONE_ACCENT: Record<StatCardTone, string> = {
  neutral: "var(--app-text-secondary)",
  teal: "var(--app-accent)",
  amber: "var(--app-warning)",
  emerald: "var(--app-success)",
  red: "var(--app-error)",
};

/**
 * StatCard — presentational KPI tile for dashboards and overviews.
 * Token-only styling so it renders correctly in both light and dark shells.
 */
export const StatCard = ({ label, value, helper, icon: Icon, tone = "neutral" }: StatCardProps) => {
  const accent = TONE_ACCENT[tone];
  const tint =
    tone === "teal"
      ? "var(--app-accent-tint)"
      : `color-mix(in srgb, ${accent} 14%, transparent)`;

  return (
    <div
      role="group"
      aria-label={label}
      data-slot="stat-card"
      className="rounded-xl border-y border-r border-l-2 border-[var(--app-border)] bg-[var(--app-surface)] p-4"
      style={{ borderLeftColor: accent }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--app-text-secondary)]">
            {label}
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--app-text)]">
            {value}
          </div>
          {helper && (
            <div className="mt-1 text-xs text-[var(--app-text-secondary)]">{helper}</div>
          )}
        </div>
        {Icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: tint, color: accent }}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
};
