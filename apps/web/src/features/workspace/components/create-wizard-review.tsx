import { AlertCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  pluralize,
  workspaceTypeLabel,
  type WizardData,
  type WizardStep,
} from "./create-wizard-config";

export interface StepReviewProps {
  data: WizardData;
  serverError: string | null;
  onEdit: (step: WizardStep) => void;
  disabled?: boolean;
}

const CHIP =
  "rounded-md border border-stone-200 bg-stone-50/60 px-2 py-0.5 text-[12px] text-stone-700";

const SUB_LABEL = "font-mono text-[11px] uppercase tracking-wider text-stone-500";

const ROW = "flex items-start gap-4 px-5 py-4";
const DT = "w-24 shrink-0 pt-0.5 font-mono text-[11px] uppercase tracking-wider text-stone-500";
const DD = "flex min-w-0 flex-1 items-start justify-between gap-3";

export const StepReview = ({ data, serverError, onEdit, disabled }: StepReviewProps) => {
  const preview = data.templatePreview;
  const ownerRole = data.templatePreview?.settings.ownerRoleLabel ?? "Owner";
  const ownerText = ownerRole.trim().toLowerCase() === "you" ? "You" : `You · ${ownerRole}`;

  return (
    <div>
      <dl className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        <div className={ROW}>
          <dt className={DT}>Name</dt>
          <dd className={DD}>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                {data.icon && (
                  <span className="text-lg" aria-hidden="true">
                    {data.icon}
                  </span>
                )}
                <span className="text-[15px] font-semibold text-stone-900">
                  {data.name.trim() || "Untitled"}
                </span>
              </div>
              {data.description.trim() && (
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  {data.description.trim()}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onEdit(1)}
              aria-label="Edit name"
            >
              Edit
            </Button>
          </dd>
        </div>

        <div className={ROW}>
          <dt className={DT}>Type</dt>
          <dd className={DD}>
            <div className="min-w-0 self-center text-sm text-stone-900">
              {workspaceTypeLabel(data.type)}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onEdit(2)}
              aria-label="Edit type"
            >
              Edit
            </Button>
          </dd>
        </div>

        <div className={ROW}>
          <dt className={DT}>Template</dt>
          <dd className={DD}>
            <div className="min-w-0">
              <p className="text-sm font-medium text-stone-900">
                {data.templateName ?? "No template"}
              </p>
              {data.templatePreview && (
                <p className="mt-1 text-[13px] text-stone-500">
                  {pluralize(data.templatePreview.folders.length, "folder")} ·{" "}
                  {pluralize(data.templatePreview.documents.length, "starter document")} ·{" "}
                  {pluralize(data.templatePreview.taskColumns.length, "task column")}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onEdit(3)}
              aria-label="Edit template"
            >
              Edit
            </Button>
          </dd>
        </div>

        <div className={ROW}>
          <dt className={DT}>Owner</dt>
          <dd className="min-w-0 flex-1 self-center text-sm text-stone-700">{ownerText}</dd>
        </div>
      </dl>

      <section className="mt-6" aria-labelledby="review-what-you-get">
        <h3 id="review-what-you-get" className="text-sm font-semibold text-stone-900">
          What you'll get
        </h3>

        {preview ? (
          <>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                { label: "Folders", singular: "folder", value: preview.folders.length },
                { label: "Documents", singular: "document", value: preview.documents.length },
                {
                  label: "Task columns",
                  singular: "task column",
                  value: preview.taskColumns.length,
                },
              ].map((tile) => (
                <div
                  key={tile.label}
                  role="group"
                  aria-label={pluralize(tile.value, tile.singular)}
                  className="rounded-lg border border-stone-200 bg-stone-50/60 p-3"
                >
                  <p aria-hidden="true" className="font-mono text-2xl tabular-nums text-stone-900">
                    {tile.value}
                  </p>
                  <p aria-hidden="true" className="mt-0.5 text-[12px] text-stone-500">
                    {tile.label}
                  </p>
                </div>
              ))}
            </div>

            {preview.folders.length > 0 && (
              <div className="mt-4">
                <p className={SUB_LABEL}>Folders</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preview.folders.map((folder) => (
                    <span key={folder} className={CHIP}>
                      {folder}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {preview.documents.length > 0 && (
              <div className="mt-4">
                <p className={SUB_LABEL}>Starter documents</p>
                <ul className="mt-2 space-y-1">
                  {preview.documents.map((doc) => (
                    <li key={doc.title} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[13px] font-medium text-stone-900">{doc.title}</span>
                      <span className="text-[12px] text-stone-500">{doc.folder}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-4 flex items-center gap-2 text-[13px] text-stone-600">
              {preview.settings.submissionWorkflowEnabled ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                  Submission workflow enabled
                </>
              ) : (
                "Direct publish — no submission gate"
              )}
            </p>
          </>
        ) : (
          <p className="mt-3 rounded-lg border border-stone-200 bg-stone-50/60 p-4 text-[13px] leading-relaxed text-stone-600">
            No template selected. We'll create an empty workspace with a default task board and no
            starter documents.
          </p>
        )}
      </section>

      {serverError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-red-700">
              We couldn't create the workspace
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-red-700">{serverError}</p>
          </div>
        </div>
      )}
    </div>
  );
};
