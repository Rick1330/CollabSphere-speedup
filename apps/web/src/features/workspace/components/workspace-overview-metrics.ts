import type { TreeNode, TreeDocumentNode } from "@/api/adapters/documents";
import { formatDueDate } from "@/lib/format";

/**
 * Minimal task shape the Overview analytics need. Structurally satisfied by
 * `TaskDetail` from `@/api/adapters/tasks`, so callers can pass the already
 * fetched task map without another query.
 */
export interface TaskLike {
  status: string;
  dueDate?: string | null;
}

export interface TaskOverview {
  total: number;
  todo: number;
  inProgress: number;
  inReview: number;
  done: number;
  backlog: number;
  /** Not-done working statuses: todo + in_progress + in_review. */
  open: number;
  /** Tasks with a due date in the past and a status other than `done`. */
  overdue: number;
}

type TaskCountField = "todo" | "inProgress" | "inReview" | "done" | "backlog";

const TASK_STATUS_FIELD: Record<string, TaskCountField> = {
  todo: "todo",
  in_progress: "inProgress",
  in_review: "inReview",
  done: "done",
  backlog: "backlog",
};

function emptyTaskOverview(): TaskOverview {
  return {
    total: 0,
    todo: 0,
    inProgress: 0,
    inReview: 0,
    done: 0,
    backlog: 0,
    open: 0,
    overdue: 0,
  };
}

function isOverdueTask(task: TaskLike): boolean {
  if (task.status === "done" || !task.dueDate) return false;
  return formatDueDate(task.dueDate).isOverdue;
}

/**
 * Derive task counts by status from the full task map (all statuses,
 * including done and backlog). Pure and synchronous — no new API calls.
 */
export function deriveTaskOverview(
  tasks: Record<string, TaskLike> | undefined,
): TaskOverview {
  const overview = emptyTaskOverview();
  if (!tasks) return overview;

  for (const task of Object.values(tasks)) {
    overview.total += 1;
    const field = TASK_STATUS_FIELD[task.status];
    if (field) overview[field] += 1;
    if (isOverdueTask(task)) overview.overdue += 1;
  }

  overview.open = overview.todo + overview.inProgress + overview.inReview;
  return overview;
}

export interface DocumentStatusSummary {
  total: number;
  draft: number;
  submitted: number;
  changesRequested: number;
  approved: number;
  archived: number;
}

type DocCountField =
  | "draft"
  | "submitted"
  | "changesRequested"
  | "approved"
  | "archived";

const DOC_STATUS_FIELD: Record<TreeDocumentNode["status"], DocCountField> = {
  draft: "draft",
  submitted: "submitted",
  changes_requested: "changesRequested",
  approved: "approved",
  archived: "archived",
};

function emptyDocumentStatusSummary(): DocumentStatusSummary {
  return {
    total: 0,
    draft: 0,
    submitted: 0,
    changesRequested: 0,
    approved: 0,
    archived: 0,
  };
}

function countDocument(
  summary: DocumentStatusSummary,
  node: TreeDocumentNode,
): void {
  summary.total += 1;
  const field = DOC_STATUS_FIELD[node.status];
  if (field) summary[field] += 1;
}

/**
 * Derive document counts by status by walking the already-fetched document
 * tree. Pure and synchronous — no new API calls.
 */
export function deriveDocumentStatusSummary(
  tree: TreeNode[] | undefined,
): DocumentStatusSummary {
  const summary = emptyDocumentStatusSummary();
  if (!tree) return summary;

  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.type === "folder") walk(node.children);
      else countDocument(summary, node);
    }
  };

  walk(tree);
  return summary;
}
