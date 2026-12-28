import { AlertCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WorkspaceTemplate } from "@/api/adapters/templates";
import {
  pluralize,
  workspaceTypeLabel,
  type WorkspaceType,
} from "./create-wizard-config";

export interface StepTemplateProps {
  workspaceType: WorkspaceType;
  selectedTemplateId: string | null;
  templates: WorkspaceTemplate[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (template: WorkspaceTemplate) => void;
  onPreview: (template: WorkspaceTemplate) => void;
  onSkip: () => void;
}

const CHIP =
  "rounded-md border border-stone-200 bg-stone-50/60 px-2 py-0.5 text-[11px] font-medium text-stone-600";

const PREVIEW_BUTTON =
  "inline-flex items-center gap-1.5 rounded-md text-[13px] font-medium text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-teal-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cs-surface)]";

const SkeletonGrid = () => (
  <>
    <div role="status" className="sr-only">
      Loading templates…
    </div>
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="motion-safe:animate-pulse rounded-xl border border-stone-200 bg-white p-5"
        >
          <div className="h-4 w-1/2 rounded bg-stone-100" />
          <div className="mt-3 h-3 w-full rounded bg-stone-100" />
          <div className="mt-2 h-3 w-2/3 rounded bg-stone-100" />
          <div className="mt-5 flex gap-1.5">
            <div className="h-5 w-16 rounded bg-stone-100" />
            <div className="h-5 w-16 rounded bg-stone-100" />
            <div className="h-5 w-16 rounded bg-stone-100" />
          </div>
        </div>
      ))}
    </div>
  </>
);

const ErrorState = ({ onRetry, onSkip }: { onRetry: () => void; onSkip: () => void }) => (
  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
    <div className="flex items-start gap-3">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
      <div>
        <h3 className="text-sm font-semibold text-red-700">Templates didn't load</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-red-700">
          We couldn't reach the template catalog. Check your connection and try again.
        </p>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
        Continue without a template
      </Button>
    </div>
  </div>
);

const EmptyState = ({ workspaceType, onSkip }: { workspaceType: WorkspaceType; onSkip: () => void }) => (
  <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-5">
    <h3 className="text-sm font-semibold text-stone-900">
      No templates for {workspaceTypeLabel(workspaceType)} yet
    </h3>
    <p className="mt-1 text-[13px] leading-relaxed text-stone-600">
      The catalog is empty for this type right now. You can start a blank workspace and add
      structure yourself.
    </p>
    <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onSkip}>
      Continue with a blank workspace
    </Button>
  </div>
);

export const StepTemplate = ({
  workspaceType,
  selectedTemplateId,
  templates,
  isPending,
  isError,
  onRetry,
  onSelect,
  onPreview,
  onSkip,
}: StepTemplateProps) => {
  if (isPending) return <SkeletonGrid />;
  if (isError) return <ErrorState onRetry={onRetry} onSkip={onSkip} />;
  if (templates.length === 0) {
    return <EmptyState workspaceType={workspaceType} onSkip={onSkip} />;
  }

  return (
    <fieldset>
      <legend className="sr-only">Workspace template</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {templates.map((template) => {
          const isSelected = selectedTemplateId === template.id;
          const { folders, documents, taskColumns, settings } = template.preview;
          return (
            <div
              key={template.id}
              className={cn(
                "flex flex-col rounded-xl border p-5 transition-colors",
                isSelected
                  ? "border-teal-300 bg-teal-50/40 shadow-card"
                  : "border-stone-200 bg-white hover:border-stone-300",
              )}
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="radio"
                  name="workspace-template"
                  value={template.id}
                  checked={isSelected}
                  onChange={() => onSelect(template)}
                  aria-label={template.name}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
                  style={{ accentColor: "var(--cs-teal-primary)" }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug text-stone-900">
                    {template.name}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-[13px] leading-relaxed text-stone-600">
                    {template.description}
                  </span>
                </span>
              </label>

              <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
                <span className={CHIP}>{pluralize(folders.length, "folder")}</span>
                <span className={CHIP}>{pluralize(documents.length, "starter doc")}</span>
                <span className={CHIP}>{pluralize(taskColumns.length, "task column")}</span>
                {settings.submissionWorkflowEnabled && (
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                    Submission workflow
                  </span>
                )}
              </div>

              <div className="mt-auto border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => onPreview(template)}
                  aria-label={`Preview ${template.name}`}
                  className={PREVIEW_BUTTON}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview structure
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
};
