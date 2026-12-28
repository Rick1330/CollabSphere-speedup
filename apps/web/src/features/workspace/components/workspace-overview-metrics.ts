import type { TreeNode } from "@/api/adapters/documents";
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

/**
 * Derive task counts by status from the full task map (all statuses,
 * including done and backlog). Pure and synchronous — no new API calls.
 */
export function deriveTaskOverview(
  tasks: Record<string, TaskLike> | undefined,
): TaskOverview {
  const overview: TaskOverview = {
    total: 0,
    todo: 0,
    inProgress: 0,
    inReview: 0,
    done: 0,
    backlog: 0,
    open: 0,
    overdue: 0,
  };
  if (!tasks) return overview;

  for (const task of Object.values(tasks)) {
    overview.total += 1;
    switch (task.status) {
      case "todo":
        overview.todo += 1;
        break;
      case "in_progress":
        overview.inProgress += 1;
        break;
      case "in_review":
        overview.inReview += 1;
        break;
      case "done":
        overview.done += 1;
        break;
      case "backlog":
        overview.backlog += 1;
        break;
      default:
        break;
    }
    if (
      task.status !== "done" &&
      task.dueDate &&
      formatDueDate(task.dueDate).isOverdue
    ) {
      overview.overdue += 1;
    }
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

/**
 * Derive document counts by status by walking the already-fetched document
 * tree. Pure and synchronous — no new API calls.
 */
export function deriveDocumentStatusSummary(
  tree: TreeNode[] | undefined,
): DocumentStatusSummary {
  const summary: DocumentStatusSummary = {
    total: 0,
    draft: 0,
    submitted: 0,
    changesRequested: 0,
    approved: 0,
    archived: 0,
  };
  if (!tree) return summary;

  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.type === "folder") {
        walk(node.children);
        continue;
      }
      summary.total += 1;
      switch (node.status) {
        case "draft":
          summary.draft += 1;
          break;
        case "submitted":
          summary.submitted += 1;
          break;
        case "changes_requested":
          summary.changesRequested += 1;
          break;
        case "approved":
          summary.approved += 1;
          break;
        case "archived":
          summary.archived += 1;
          break;
        default:
          break;
      }
    }
  };

  walk(tree);
  return summary;
}
