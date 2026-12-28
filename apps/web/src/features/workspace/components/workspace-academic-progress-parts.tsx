import { Link } from "react-router-dom";
import {
  GraduationCap,
  Clock,
  CheckCircle2,
  MessageSquareWarning,
  FileText,
  ChevronRight,
  Users,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  relativeTime,
  fullDateTime,
  getInitials,
  getAvatarColor,
} from "@/lib/format";

export interface AcademicCounts {
  draft: number;
  submitted: number;
  changes_requested: number;
  approved: number;
}

export interface AcademicQueueRowItem {
  documentId: string;
  documentTitle: string;
  folderPath?: string | null;
  studentId: string;
  studentName: string;
  status: "submitted" | "changes_requested" | "approved" | "draft";
  lastEventAt: string;
}

export interface StudentOpenCycle {
  studentId: string;
  studentName: string;
  openCount: number;
  lastEventAt: string;
}

export interface AcademicSnapshotData {
  counts: AcademicCounts;
  awaitingReview: AcademicQueueRowItem[];
  recentlyReviewed: AcademicQueueRowItem[];
  studentsWithOpenCycles: StudentOpenCycle[];
}

export const AcademicHeader = ({
  base,
  isSupervisorView,
}: {
  base: string;
  isSupervisorView: boolean;
}) => (
  <div className="flex items-end justify-between gap-3 mb-4">
    <div className="min-w-0">
      <p className="font-mono text-[10px] text-[var(--app-warning)] tracking-[0.22em] uppercase font-semibold inline-flex items-center gap-1.5">
        <GraduationCap className="h-3.5 w-3.5" />
        Academic
      </p>
      <h2
        id="academic-progress-heading"
        className="text-[15px] font-semibold text-[var(--app-text)] tracking-tight mt-1"
      >
        {isSupervisorView ? "Supervisor progress" : "Review activity"}
      </h2>
    </div>
    <Link
      to={`${base}/analytics`}
      className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors inline-flex items-center gap-1 flex-shrink-0"
    >
      Full analytics
      <ChevronRight className="h-3.5 w-3.5" />
    </Link>
  </div>
);

export const AcademicProgressLoading = () => (
  <section aria-labelledby="academic-progress-heading" className="mt-10">
    <div className="flex items-center gap-2 text-sm text-stone-500 py-8" aria-busy="true">
      <Loader2 className="h-4 w-4 animate-spin" />
      Loading academic progress…
    </div>
  </section>
);

export const AcademicProgressError = ({ onRetry }: { onRetry: () => void }) => (
  <section aria-labelledby="academic-progress-heading" className="mt-10">
    <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[var(--app-error)]">
      <span>Couldn’t load document status for this workspace.</span>
      <button
        type="button"
        onClick={onRetry}
        className="h-8 px-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-elevated)] text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-border-strong)] transition-colors flex-shrink-0"
      >
        Retry
      </button>
    </div>
  </section>
);

const TILE_TONE_ACCENT: Record<"stone" | "amber" | "red" | "emerald", string | null> = {
  stone: null,
  amber: "var(--app-warning)",
  red: "var(--app-error)",
  emerald: "var(--app-success)",
};

const CountTile = ({
  label,
  value,
  tone,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: number;
  tone: "stone" | "amber" | "red" | "emerald";
  icon: typeof FileText;
  highlight?: boolean;
}) => {
  const accent = TILE_TONE_ACCENT[tone];
  return (
    <div
      className={cn(
        "rounded-xl border border-l-2 border-[var(--app-border)] bg-[var(--app-surface)] p-3.5",
        highlight && "ring-1 ring-[var(--app-warning)]",
      )}
      style={accent ? { borderLeftColor: accent } : undefined}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--app-text-secondary)]">
          {label}
        </span>
        <Icon
          className="h-3.5 w-3.5"
          style={{ color: accent ?? "var(--app-text-tertiary)" }}
          aria-hidden="true"
        />
      </div>
      <div
        className="mt-1.5 text-[26px] tracking-tight text-[var(--app-text)] leading-none tabular-nums"
        style={{ fontFamily: "Georgia, 'Iowan Old Style', serif", fontWeight: 600 }}
      >
        {value}
      </div>
    </div>
  );
};

export const CountStrip = ({
  counts,
  isSupervisorView,
}: {
  counts: AcademicCounts;
  isSupervisorView: boolean;
}) => (
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
    <CountTile label="Draft" value={counts.draft} tone="stone" icon={FileText} />
    <CountTile
      label="Submitted"
      value={counts.submitted}
      tone="amber"
      icon={Clock}
      highlight={counts.submitted > 0 && isSupervisorView}
    />
    <CountTile
      label="Changes"
      value={counts.changes_requested}
      tone="red"
      icon={MessageSquareWarning}
    />
    <CountTile
      label="Approved"
      value={counts.approved}
      tone="emerald"
      icon={CheckCircle2}
    />
  </div>
);

const VISIBLE_QUEUE = 5;

const AwaitingReviewEmpty = () => (
  <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
    <div className="h-8 w-8 rounded-lg bg-[var(--app-elevated)] border border-[var(--app-border)] flex items-center justify-center">
      <CheckCircle2 className="h-4 w-4 text-[var(--app-success)]" aria-hidden="true" />
    </div>
    <p className="text-[13px] font-semibold text-[var(--app-text)]">Nothing waiting</p>
    <p className="text-xs text-[var(--app-text-secondary)]">You're caught up on reviews.</p>
  </div>
);

export const AwaitingReviewCard = ({
  items,
  base,
  isSupervisorView,
}: {
  items: AcademicQueueRowItem[];
  base: string;
  isSupervisorView: boolean;
}) => {
  const queue = items.slice(0, VISIBLE_QUEUE);
  const overflow = Math.max(0, items.length - VISIBLE_QUEUE);
  return (
    <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-stone-600 font-semibold">
            {isSupervisorView ? "Awaiting your review" : "Awaiting review"}
          </span>
          {items.length > 0 && (
            <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[var(--app-elevated)] border border-[var(--app-border)] text-[10px] font-mono font-semibold text-[var(--app-warning)] flex items-center justify-center tabular-nums">
              {items.length}
            </span>
          )}
        </div>
      </div>
      {queue.length === 0 ? (
        <AwaitingReviewEmpty />
      ) : (
        <ul className="divide-y divide-stone-100">
          {queue.map((item) => (
            <QueueRow key={item.documentId} item={item} base={base} />
          ))}
          {overflow > 0 && (
            <li className="px-4 py-2.5 text-center">
              <Link
                to={`${base}/documents?status=submitted`}
                className="text-[12px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)]"
              >
                View all {items.length} submissions →
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export const RecentlyReviewedCard = ({
  items,
  base,
}: {
  items: AcademicQueueRowItem[];
  base: string;
}) => (
  <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
    <div className="px-4 py-3 border-b border-stone-100">
      <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-stone-600 font-semibold">
        Recently reviewed
      </span>
    </div>
    {items.length === 0 ? (
      <div className="flex flex-col items-center gap-2 px-4 py-5 text-center">
        <div className="h-8 w-8 rounded-lg bg-[var(--app-elevated)] border border-[var(--app-border)] flex items-center justify-center">
          <CheckCircle2
            className="h-4 w-4 text-[var(--app-text-tertiary)]"
            aria-hidden="true"
          />
        </div>
        <p className="text-xs text-[var(--app-text-secondary)]">No recent decisions.</p>
      </div>
    ) : (
      <ul className="divide-y divide-stone-100">
        {items.slice(0, 3).map((item) => (
          <QueueRow key={item.documentId} item={item} base={base} compact />
        ))}
      </ul>
    )}
  </div>
);

export const StudentsOpenCyclesCard = ({
  students,
}: {
  students: StudentOpenCycle[];
}) => (
  <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
    <div className="px-4 py-3 border-b border-stone-100 flex items-center gap-2">
      <Users className="h-3.5 w-3.5 text-stone-500" />
      <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-stone-600 font-semibold">
        Students with open cycles
      </span>
    </div>
    <ul className="divide-y divide-stone-100">
      {students.slice(0, 4).map((s) => (
        <li
          key={s.studentId}
          className="px-4 py-2.5 flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <span
              className="h-6 w-6 rounded-full text-[10px] font-semibold text-white inline-flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: getAvatarColor(s.studentId) }}
            >
              {getInitials(s.studentName, 1)}
            </span>
            <span className="text-[13px] font-medium text-stone-800 truncate">
              {s.studentName}
            </span>
          </span>
          <span className="font-mono text-[10px] text-stone-500 tabular-nums tracking-wider flex-shrink-0">
            {s.openCount} open ·{" "}
            <time dateTime={s.lastEventAt} title={fullDateTime(s.lastEventAt)}>
              {relativeTime(s.lastEventAt)}
            </time>
          </span>
        </li>
      ))}
    </ul>
  </div>
);

const QUEUE_STATUS_META: Record<
  AcademicQueueRowItem["status"],
  { cls: string; label: string }
> = {
  approved: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "APPROVED" },
  changes_requested: { cls: "bg-red-50 text-red-700 border-red-200", label: "CHANGES" },
  submitted: { cls: "bg-amber-50 text-amber-700 border-amber-200", label: "SUBMITTED" },
  draft: { cls: "bg-stone-100 text-stone-600 border-stone-200", label: "DRAFT" },
};

const isQueueRowOverdue = (item: AcademicQueueRowItem): boolean =>
  item.status === "submitted" &&
  Date.now() - new Date(item.lastEventAt).getTime() > 24 * 60 * 60 * 1000;

const QueueRow = ({
  item,
  base,
  compact,
}: {
  item: AcademicQueueRowItem;
  base: string;
  compact?: boolean;
}) => {
  const statusMeta = QUEUE_STATUS_META[item.status];
  const isOverdue = isQueueRowOverdue(item);

  return (
    <li>
      <Link
        to={`${base}/documents/${item.documentId}`}
        className={cn(
          "flex items-center gap-3 px-4 hover:bg-stone-50 transition-colors group",
          compact ? "py-2.5" : "py-3",
        )}
      >
        <span
          className="h-8 w-8 rounded-full text-[10px] font-semibold text-white inline-flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: getAvatarColor(item.studentId) }}
          aria-hidden="true"
        >
          {getInitials(item.studentName, 1)}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-medium text-stone-900 truncate group-hover:text-[var(--app-accent)] transition-colors">
            {item.documentTitle}
          </p>
          <p className="text-[11.5px] text-stone-500 truncate mt-0.5">
            {item.studentName}
            {item.folderPath && <span className="text-stone-400"> · {item.folderPath}</span>}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span
            className={cn(
              "font-mono text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded border",
              statusMeta.cls,
            )}
          >
            {statusMeta.label}
          </span>
          <span
            className={cn(
              "font-mono text-[10px] tabular-nums tracking-wider inline-flex items-center gap-1",
              isOverdue ? "text-red-600 font-semibold" : "text-stone-400",
            )}
            title={fullDateTime(item.lastEventAt)}
          >
            {isOverdue && <AlertCircle className="h-3 w-3" />}
            {relativeTime(item.lastEventAt)}
          </span>
        </div>
      </Link>
    </li>
  );
};
