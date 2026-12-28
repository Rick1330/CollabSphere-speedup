import { Link } from "react-router-dom";
import { FileText, FilePlus, Lock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { relativeTime, fullDateTime } from "@/lib/format";
import { SectionHeader } from "@/components/shared/section-header";
import { CountChip } from "@/components/shared/page-header";
import { SectionError } from "@/components/shared/section-error";
import type { DocItem } from "./workspace-home-data";

interface PanelQuery {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

const DOC_STATUS_BADGE: Record<DocItem["status"], string> = {
  draft: "",
  submitted: "bg-amber-50 text-amber-600 border-amber-200",
  changes_requested: "bg-red-50 text-red-600 border-red-200",
  approved: "bg-emerald-50 text-emerald-600 border-emerald-200",
  archived: "bg-stone-100 text-stone-500 border-stone-200",
};

const isRecentlyEdited = (updatedAt: string) =>
  Date.now() - new Date(updatedAt).getTime() < 60 * 60 * 1000;

const DocumentRow = ({ doc, base }: { doc: DocItem; base: string }) => (
  <li>
    <Link
      to={`${base}/documents/${doc.id}`}
      className="group flex items-center gap-3 py-3 px-3 -mx-3 rounded-lg hover:bg-stone-50 transition-colors duration-150"
    >
      <div className="h-9 w-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center flex-shrink-0 group-hover:bg-[var(--app-accent-tint)] group-hover:border-[var(--app-accent)] transition-colors duration-200">
        <FileText
          className="h-4 w-4 text-stone-400 group-hover:text-[var(--app-accent)] transition-colors duration-200"
          aria-hidden="true"
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-stone-900 truncate group-hover:text-[var(--app-accent)] transition-colors duration-200">
          {doc.title}
        </p>
        <p className="text-xs text-stone-400 truncate mt-0.5">
          {doc.folderPath || "Root"}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isRecentlyEdited(doc.updatedAt) && (
          <div
            className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0"
            title="Recently edited"
            aria-label="Recently edited"
          />
        )}
        {doc.isLocked && (
          <Lock
            className="h-3.5 w-3.5 text-[var(--app-warning)] flex-shrink-0"
            aria-label={`Locked by ${doc.lockedBy?.fullName ?? "unknown"}`}
          />
        )}
        {doc.status !== "draft" && (
          <span
            className={cn(
              "text-[9px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded border",
              DOC_STATUS_BADGE[doc.status],
            )}
          >
            {doc.status === "changes_requested"
              ? "CHANGES"
              : doc.status.toUpperCase()}
          </span>
        )}
        <time
          dateTime={doc.updatedAt}
          title={fullDateTime(doc.updatedAt)}
          className="font-mono text-[10px] text-stone-400 tracking-wider hidden sm:inline"
        >
          {relativeTime(doc.updatedAt)}
        </time>
      </div>
    </Link>
  </li>
);

const EmptyDocs = ({
  base,
  canCreate,
  viewerOnly,
}: {
  base: string;
  canCreate: boolean;
  viewerOnly: boolean;
}) => (
  <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50/50 py-10 text-center">
    <div className="h-10 w-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center mx-auto">
      <FileText className="h-5 w-5 text-stone-400" aria-hidden="true" />
    </div>
    <h3 className="text-sm font-semibold text-stone-900 mt-4">No documents yet</h3>
    <p className="text-sm text-stone-500 mt-1.5 max-w-xs mx-auto">
      {viewerOnly
        ? "No documents have been created in this workspace yet."
        : "Create your first document to start collaborating."}
    </p>
    {canCreate && (
      <Link to={`${base}/documents/new`}>
        <button
          type="button"
          className="mt-4 h-8 px-4 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition-colors flex items-center gap-1.5 mx-auto shadow-sm"
        >
          <FilePlus className="h-3.5 w-3.5" />
          New document
        </button>
      </Link>
    )}
  </div>
);

interface RecentDocumentsSectionProps {
  base: string;
  canCreate: boolean;
  viewerOnly: boolean;
  docMetaCount: number;
  docs: DocItem[];
  query: PanelQuery;
}

const DocumentsBody = ({
  base,
  canCreate,
  viewerOnly,
  docs,
  query,
}: Omit<RecentDocumentsSectionProps, "docMetaCount">) => {
  if (query.isPending) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-14 text-sm text-stone-500"
        aria-busy="true"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading documents…
      </div>
    );
  }
  if (query.isError) {
    return (
      <SectionError
        sectionName="documents"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (docs.length === 0) {
    return <EmptyDocs base={base} canCreate={canCreate} viewerOnly={viewerOnly} />;
  }
  return (
    <ul className="divide-y divide-stone-100">
      {docs.map((doc) => (
        <DocumentRow key={doc.id} doc={doc} base={base} />
      ))}
    </ul>
  );
};

export const RecentDocumentsSection = ({
  base,
  canCreate,
  viewerOnly,
  docMetaCount,
  docs,
  query,
}: RecentDocumentsSectionProps) => (
  <section aria-labelledby="recent-docs-heading">
    <SectionHeader
      id="recent-docs-heading"
      variant="primary"
      title="Recent documents"
      count={<CountChip value={docMetaCount} />}
      action={
        <Link
          to={`${base}/documents`}
          className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors"
        >
          View all →
        </Link>
      }
    />

    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <DocumentsBody
        base={base}
        canCreate={canCreate}
        viewerOnly={viewerOnly}
        docs={docs}
        query={query}
      />
    </div>
  </section>
);
