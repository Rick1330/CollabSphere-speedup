import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { TYPE_OPTIONS, pluralize, type WorkspaceType } from "./create-wizard-config";

export interface StepTypeProps {
  selectedType: WorkspaceType | null;
  templateCounts?: Partial<Record<WorkspaceType, number>>;
  countsPending: boolean;
  countsError: boolean;
  onSelect: (type: WorkspaceType) => void;
}

export const StepType = ({
  selectedType,
  templateCounts,
  countsPending,
  countsError,
  onSelect,
}: StepTypeProps) => (
  <fieldset className="space-y-3">
    <legend className="sr-only">Workspace type</legend>
    {TYPE_OPTIONS.map((opt) => {
      const isSelected = selectedType === opt.type;
      const count = templateCounts?.[opt.type];
      const showCount = !countsError && (countsPending || count !== undefined);

      return (
        <label
          key={opt.type}
          className={cn(
            "flex cursor-pointer gap-4 rounded-xl border p-5 transition-colors",
            isSelected
              ? "border-teal-300 bg-teal-50/40 shadow-card"
              : "border-stone-200 bg-white hover:border-stone-300",
          )}
        >
          <input
            type="radio"
            name="workspace-type"
            value={opt.type}
            checked={isSelected}
            onChange={() => onSelect(opt.type)}
            aria-label={opt.title}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
            style={{ accentColor: "var(--cs-teal-primary)" }}
          />
          <span
            aria-hidden="true"
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              opt.tileClassName,
            )}
          >
            <opt.Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-[17px] font-semibold text-stone-900">{opt.title}</span>
              {showCount && (
                <span className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                  {countsPending ? "…" : pluralize(count ?? 0, "template")}
                </span>
              )}
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-stone-600">{opt.blurb}</span>
            <span className="mt-3 block space-y-1.5">
              {opt.capabilities.map((capability) => (
                <span
                  key={capability}
                  className="flex items-start gap-2 text-[13px] leading-snug text-stone-600"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{capability}</span>
                </span>
              ))}
            </span>
            <span className="mt-3 flex items-center gap-1.5 text-[12px] text-stone-500">
              <opt.Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {opt.workflowNote}
            </span>
          </span>
        </label>
      );
    })}
  </fieldset>
);
