import type { ReactNode } from "react";
import { AlertCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  pluralize,
  workspaceTypeLabel,
  type WizardData,
  type WizardStep,
} from "./create-wizard-config";

type Preview = NonNullable<WizardData["templatePreview"]>;

const CHIP =
  "rounded-md border border-stone-200 bg-stone-50/60 px-2 py-0.5 text-[12px] text-stone-700";

const SUB_LABEL = "font-mono text-[11px] uppercase tracking-wider text-stone-500";

const ROW = "flex items-start gap-4 px-5 py-4";
const DT = "w-24 shrink-0 pt-0.5 font-mono text-[11px] uppercase tracking-wider text-stone-500";
const DD = "flex min-w-0 flex-1 items-start justify-between gap-3";

interface EditConfig {
  step: WizardStep;
  ariaLabel: string;
  onEdit: (step: WizardStep) => void;
  disabled?: boolean;
}

const EditButton = ({ step, ariaLabel, onEdit, disabled }: EditConfig) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    disabled={disabled}
    onClick={() => onEdit(step)}
    aria-label={ariaLabel}
  >
    Edit
  </Button>
);

const ReviewRow = ({
  label,
  edit,
  children,
}: {
  label: string;
  edit?: EditConfig;
  children: ReactNode;
}) => (
  <div className={ROW}>
    <dt className={DT}>{label}</dt>
    <dd className={DD}>
      {children}
      {edit && <EditButton {...edit} />}
    </dd>
  </div>
);

function ownerLabelText(ownerRole: string): string {
  if (ownerRole.trim().toLowerCase() === "you") return "You";
  return `You · ${ownerRole}`;
}

function templateCountsLine(preview: Preview): string {
  return [
    pluralize(preview.folders.length, "folder"),
    pluralize(preview.documents.length, "starter document"),
    pluralize(preview.taskColumns.length, "task column"),
  ].join(" · ");
}

export const ReviewSummary = ({
  data,
  onEdit,
  disabled,
}: {
  data: WizardData;
  onEdit: (step: WizardStep) => void;
  disabled?: boolean;
}) => {
  const preview = data.templatePreview;
  const ownerText = ownerLabelText(preview?.settings.ownerRoleLabel ?? "Owner");
  const description = data.description.trim();

  return (
    <dl className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
      <ReviewRow label="Name" edit={{ step: 1, ariaLabel: "Edit name", onEdit, disabled }}>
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
          {description && (
            <p className="mt-1 text-sm leading-relaxed text-stone-600">{description}</p>
          )}
        </div>
      </ReviewRow>

      <ReviewRow label="Type" edit={{ step: 2, ariaLabel: "Edit type", onEdit, disabled }}>
        <div className="min-w-0 self-center text-sm text-stone-900">
          {workspaceTypeLabel(data.type)}
        </div>
      </ReviewRow>

      <ReviewRow label="Template" edit={{ step: 3, ariaLabel: "Edit template", onEdit, disabled }}>
        <div className="min-w-0">
          <p className="text-sm font-medium text-stone-900">
            {data.templateName ?? "No template"}
          </p>
          {preview && (
            <p className="mt-1 text-[13px] text-stone-500">{templateCountsLine(preview)}</p>
          )}
        </div>
      </ReviewRow>

      <div className={ROW}>
        <dt className={DT}>Owner</dt>
        <dd className="min-w-0 flex-1 self-center text-sm text-stone-700">{ownerText}</dd>
      </div>
    </dl>
  );
};

function getTiles(preview: Preview) {
  return [
    { label: "Folders", singular: "folder", value: preview.folders.length },
    { label: "Documents", singular: "document", value: preview.documents.length },
    { label: "Task columns", singular: "task column", value: preview.taskColumns.length },
  ];
}

const StatTiles = ({ preview }: { preview: Preview }) => (
  <div className="mt-3 grid grid-cols-3 gap-3">
    {getTiles(preview).map((tile) => (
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
);

const FolderChips = ({ folders }: { folders: string[] }) => {
  if (folders.length === 0) return null;
  return (
    <div className="mt-4">
      <p className={SUB_LABEL}>Folders</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {folders.map((folder) => (
          <span key={folder} className={CHIP}>
            {folder}
          </span>
        ))}
      </div>
    </div>
  );
};

const DocumentList = ({ documents }: { documents: Preview["documents"] }) => {
  if (documents.length === 0) return null;
  return (
    <div className="mt-4">
      <p className={SUB_LABEL}>Starter documents</p>
      <ul className="mt-2 space-y-1">
        {documents.map((doc) => (
          <li key={doc.title} className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[13px] font-medium text-stone-900">{doc.title}</span>
            <span className="text-[12px] text-stone-500">{doc.folder}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const WorkflowLine = ({ enabled }: { enabled: boolean }) => (
  <p className="mt-4 flex items-center gap-2 text-[13px] text-stone-600">
    {enabled ? (
      <>
        <Check className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
        Submission workflow enabled
      </>
    ) : (
      "Direct publish — no submission gate"
    )}
  </p>
);

const PreviewDetails = ({ preview }: { preview: Preview }) => (
  <>
    <StatTiles preview={preview} />
    <FolderChips folders={preview.folders} />
    <DocumentList documents={preview.documents} />
    <WorkflowLine enabled={preview.settings.submissionWorkflowEnabled} />
  </>
);

const NoTemplateNote = () => (
  <p className="mt-3 rounded-lg border border-stone-200 bg-stone-50/60 p-4 text-[13px] leading-relaxed text-stone-600">
    No template selected. We'll create an empty workspace with a default task board and no starter
    documents.
  </p>
);

export const WhatYouGet = ({ preview }: { preview?: Preview }) => (
  <section className="mt-6" aria-labelledby="review-what-you-get">
    <h3 id="review-what-you-get" className="text-sm font-semibold text-stone-900">
      What you'll get
    </h3>
    {preview ? <PreviewDetails preview={preview} /> : <NoTemplateNote />}
  </section>
);

export const ReviewErrorAlert = ({ message }: { message: string }) => (
  <div
    role="alert"
    className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
  >
    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
    <div>
      <p className="text-sm font-semibold text-red-700">We couldn't create the workspace</p>
      <p className="mt-1 text-[13px] leading-relaxed text-red-700">{message}</p>
    </div>
  </div>
);
