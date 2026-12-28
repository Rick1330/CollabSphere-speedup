import { Link } from "react-router-dom";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { cn } from "@/lib/utils";
import type { TreeNode } from "@/api/adapters/documents";
import {
  deriveDocumentStatusSummary,
  deriveTaskOverview,
  type TaskLike,
} from "./workspace-overview-metrics";

interface Segment {
  key: string;
  label: string;
  count: number;
  color: string;
}

const SegmentedBar = ({
  segments,
  total,
  label,
}: {
  segments: Segment[];
  total: number;
  label: string;
}) => (
  <div>
    <div
      className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--app-elevated)]"
      aria-hidden="true"
    >
      {segments
        .filter((s) => s.count > 0)
        .map((s) => (
          <div
            key={s.key}
            style={{
              width: `${(s.count / total) * 100}%`,
              backgroundColor: s.color,
            }}
            title={`${s.label}: ${s.count}`}
          />
        ))}
    </div>
    <ul
      className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5"
      aria-label={label}
    >
      {segments.map((s) => (
        <li
          key={s.key}
          className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--app-text-secondary)]"
        >
          <span
            className="h-2 w-2 flex-shrink-0 rounded-sm"
            style={{ backgroundColor: s.color }}
            aria-hidden="true"
          />
          <span>{s.label}</span>
          <span className="font-mono text-[11px] tabular-nums text-[var(--app-text)]">
            {s.count}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

interface WorkspaceOverviewAnalyticsProps {
  workspaceId: string;
  workspaceType: "professional" | "academic" | "general";
  tasks: Record<string, TaskLike>;
  tree: TreeNode[];
  canViewAnalytics: boolean;
}

/**
 * Client-side analytics for the Workspace Overview. Everything here is
 * derived from data the Overview already fetched (task map + document tree);
 * no additional API calls are made.
 */
export const WorkspaceOverviewAnalytics = ({
  workspaceId,
  workspaceType,
  tasks,
  tree,
  canViewAnalytics,
}: WorkspaceOverviewAnalyticsProps) => {
  const taskOv = deriveTaskOverview(tasks);
  const docOv = deriveDocumentStatusSummary(tree);

  // Academic workspaces already show document status counts in the
  // supervisor-progress section, so the doc summary is only for others.
  const showDocSummary = workspaceType !== "academic" && docOv.total > 0;
  const base = `/w/${workspaceId}`;

  const taskSegments: Segment[] = [
    { key: "todo", label: "To do", count: taskOv.todo, color: "var(--app-text-tertiary)" },
    { key: "in_progress", label: "In progress", count: taskOv.inProgress, color: "var(--app-accent)" },
    { key: "in_review", label: "In review", count: taskOv.inReview, color: "var(--app-warning)" },
    { key: "done", label: "Done", count: taskOv.done, color: "var(--app-success)" },
    { key: "backlog", label: "Backlog", count: taskOv.backlog, color: "var(--app-border-strong)" },
  ];

  const docSegments: Segment[] = [
    { key: "draft", label: "Draft", count: docOv.draft, color: "var(--app-text-tertiary)" },
    { key: "submitted", label: "Submitted", count: docOv.submitted, color: "var(--app-warning)" },
    { key: "changes_requested", label: "Changes", count: docOv.changesRequested, color: "var(--app-error)" },
    { key: "approved", label: "Approved", count: docOv.approved, color: "var(--app-success)" },
    { key: "archived", label: "Archived", count: docOv.archived, color: "var(--app-border-strong)" },
  ];

  const donePct = taskOv.total > 0 ? Math.round((taskOv.done / taskOv.total) * 100) : 0;

  return (
    <section aria-labelledby="overview-analytics-heading" className="mt-8">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-[var(--app-text-secondary)] tracking-[0.22em] uppercase font-semibold">
            Overview
          </p>
          <h2
            id="overview-analytics-heading"
            className="text-[15px] font-semibold text-[var(--app-text)] tracking-tight mt-1"
          >
            Workspace pulse
          </h2>
        </div>
        {canViewAnalytics && (
          <Link
            to={`${base}/analytics`}
            className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors inline-flex items-center gap-1 flex-shrink-0"
          >
            View analytics
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-5",
          showDocSummary && "lg:grid-cols-[1.4fr_1fr]",
        )}
      >
        {/* Task overview */}
        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-[13px] font-semibold text-[var(--app-text)]">
              Task overview
            </h3>
            {taskOv.total > 0 && (
              <span className="font-mono text-[10px] text-[var(--app-text-secondary)] tracking-wider uppercase tabular-nums">
                {taskOv.total} total
              </span>
            )}
          </div>

          {taskOv.total === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--app-border)] bg-[var(--app-elevated)] px-4 py-6 text-center text-xs text-[var(--app-text-secondary)]">
              No tasks yet. Task status will be summarised here once work begins.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <StatCard
                  label="Total tasks"
                  value={taskOv.total}
                  icon={CheckSquare}
                />
                <StatCard
                  label="Open"
                  value={taskOv.open}
                  icon={Clock}
                  tone="teal"
                  helper="not done"
                />
                <StatCard
                  label="Overdue"
                  value={taskOv.overdue}
                  icon={AlertCircle}
                  tone={taskOv.overdue > 0 ? "red" : "neutral"}
                  helper={taskOv.overdue > 0 ? "past due" : "on track"}
                />
                <StatCard
                  label="Done"
                  value={taskOv.done}
                  icon={CheckCircle2}
                  tone="emerald"
                  helper={`${donePct}% complete`}
                />
              </div>
              <div className="mt-4">
                <SegmentedBar
                  segments={taskSegments}
                  total={taskOv.total}
                  label="Task status distribution"
                />
              </div>
            </>
          )}
        </div>

        {/* Document status summary (non-academic only) */}
        {showDocSummary && (
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-[13px] font-semibold text-[var(--app-text)] flex items-center gap-2">
                <FileText
                  className="h-3.5 w-3.5 text-[var(--app-text-tertiary)]"
                  aria-hidden="true"
                />
                Document status
              </h3>
              <span className="font-mono text-[10px] text-[var(--app-text-secondary)] tracking-wider uppercase tabular-nums">
                {docOv.total} {docOv.total === 1 ? "doc" : "docs"}
              </span>
            </div>
            <SegmentedBar
              segments={docSegments}
              total={docOv.total}
              label="Document status distribution"
            />
          </div>
        )}
      </div>
    </section>
  );
};
