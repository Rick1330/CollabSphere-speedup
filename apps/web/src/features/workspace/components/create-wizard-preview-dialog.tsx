import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { WorkspaceTemplate } from "@/api/adapters/templates";

const CHIP =
  "rounded-md border border-stone-200 bg-stone-50/60 px-2 py-0.5 text-[12px] text-stone-700";

const PreviewSection = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500">{label}</dt>
    <dd className="mt-1.5">{children}</dd>
  </div>
);

export const TemplatePreviewDialog = ({
  template,
  onClose,
  onUse,
}: {
  template: WorkspaceTemplate | null;
  onClose: () => void;
  onUse: (template: WorkspaceTemplate) => void;
}) => (
  <Dialog open={!!template} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
      {template && (
        <>
          <DialogHeader>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-700">
              {template.category} template
            </p>
            <DialogTitle className="font-serif text-2xl tracking-tight text-stone-900">
              {template.name}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-stone-600">
              {template.description}
            </DialogDescription>
          </DialogHeader>

          <dl className="space-y-4 py-4">
            <PreviewSection label="Folders">
              {template.preview.folders.length === 0 ? (
                <p className="text-[13px] text-stone-500">Starts with no folders</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {template.preview.folders.map((folder) => (
                    <span key={folder} className={CHIP}>
                      {folder}
                    </span>
                  ))}
                </div>
              )}
            </PreviewSection>

            <PreviewSection label="Starter documents">
              {template.preview.documents.length === 0 ? (
                <p className="text-[13px] text-stone-500">No starter documents</p>
              ) : (
                <ul className="space-y-1">
                  {template.preview.documents.map((doc) => (
                    <li
                      key={doc.title}
                      className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-stone-900"
                    >
                      <span>{doc.title}</span>
                      <span className="font-mono text-[11px] text-stone-500">in {doc.folder}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PreviewSection>

            <PreviewSection label="Task board">
              {template.preview.taskColumns.length === 0 ? (
                <p className="text-[13px] text-stone-500">No task columns</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {template.preview.taskColumns.map((column) => (
                    <span key={column} className={CHIP}>
                      {column}
                    </span>
                  ))}
                </div>
              )}
            </PreviewSection>

            <PreviewSection label="Roles">
              <div className="flex flex-wrap gap-1.5">
                <span className={CHIP}>
                  Owner · {template.preview.settings.ownerRoleLabel ?? "Owner"}
                </span>
                <span className={CHIP}>Member · {template.preview.settings.roleLabel}</span>
              </div>
            </PreviewSection>

            <PreviewSection label="Workflow">
              <p className="text-[13px] leading-relaxed text-stone-700">
                {template.preview.settings.submissionWorkflowEnabled
                  ? "Submission workflow on — documents are submitted for review before publishing."
                  : "Direct publish — no submission review step."}
              </p>
            </PreviewSection>
          </dl>

          <DialogFooter className="gap-2 sm:space-x-0">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" onClick={() => onUse(template)}>
              Use this template
            </Button>
          </DialogFooter>
        </>
      )}
    </DialogContent>
  </Dialog>
);
