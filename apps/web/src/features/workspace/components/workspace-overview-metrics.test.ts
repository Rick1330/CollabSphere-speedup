import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TreeNode } from "@/api/adapters/documents";
import {
  deriveDocumentStatusSummary,
  deriveTaskOverview,
  type TaskLike,
} from "./workspace-overview-metrics";

const NOW = new Date(2026, 5, 15, 12, 0, 0);

/** Local-time ISO timestamp so day-boundary assertions are timezone-stable. */
const at = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month - 1, day, hour, 0, 0).toISOString();

const doc = (
  id: string,
  status: "draft" | "submitted" | "changes_requested" | "approved" | "archived",
): TreeNode => ({
  type: "document",
  id,
  title: `Doc ${id}`,
  status,
  updatedAt: at(2026, 6, 1),
});

const folder = (id: string, children: TreeNode[]): TreeNode => ({
  type: "folder",
  id,
  name: `Folder ${id}`,
  children,
});

describe("deriveTaskOverview", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns all zeros for undefined or empty task maps", () => {
    const zeros = {
      total: 0,
      todo: 0,
      inProgress: 0,
      inReview: 0,
      done: 0,
      backlog: 0,
      open: 0,
      overdue: 0,
    };
    expect(deriveTaskOverview(undefined)).toEqual(zeros);
    expect(deriveTaskOverview({})).toEqual(zeros);
  });

  it("counts every status bucket and defines open as todo + in_progress + in_review", () => {
    const tasks: Record<string, TaskLike> = {
      "t-todo": { status: "todo" },
      "t-todo-2": { status: "todo" },
      "t-progress": { status: "in_progress" },
      "t-review": { status: "in_review" },
      "t-done": { status: "done" },
      "t-backlog": { status: "backlog" },
    };

    expect(deriveTaskOverview(tasks)).toEqual({
      total: 6,
      todo: 2,
      inProgress: 1,
      inReview: 1,
      done: 1,
      backlog: 1,
      // Excludes done and backlog.
      open: 4,
      overdue: 0,
    });
  });

  it("counts an unrecognised status in total only and leaves it out of open", () => {
    const result = deriveTaskOverview({
      "t-unknown": { status: "blocked" },
      "t-todo": { status: "todo" },
    });
    expect(result.total).toBe(2);
    expect(result.todo).toBe(1);
    expect(result.open).toBe(1);
  });

  it("counts overdue only for non-done tasks with a due date strictly before today", () => {
    const tasks: Record<string, TaskLike> = {
      "past-todo": { status: "todo", dueDate: at(2026, 6, 14) },
      "past-progress": { status: "in_progress", dueDate: at(2026, 6, 10) },
      "past-review": { status: "in_review", dueDate: at(2026, 6, 1) },
      "past-backlog": { status: "backlog", dueDate: at(2026, 6, 14) },
      // Done past-due work is not overdue.
      "past-done": { status: "done", dueDate: at(2026, 6, 1) },
      // Due earlier today is due today, not overdue.
      "earlier-today": { status: "todo", dueDate: at(2026, 6, 15, 8) },
      "later-today": { status: "todo", dueDate: at(2026, 6, 15, 18) },
      "tomorrow": { status: "todo", dueDate: at(2026, 6, 16) },
      "no-due-date": { status: "todo" },
      "null-due-date": { status: "todo", dueDate: null },
    };

    const result = deriveTaskOverview(tasks);

    expect(result.total).toBe(10);
    expect(result.overdue).toBe(4);
  });
});

describe("deriveDocumentStatusSummary", () => {
  it("returns all zeros for undefined or empty trees", () => {
    const zeros = {
      total: 0,
      draft: 0,
      submitted: 0,
      changesRequested: 0,
      approved: 0,
      archived: 0,
    };
    expect(deriveDocumentStatusSummary(undefined)).toEqual(zeros);
    expect(deriveDocumentStatusSummary([])).toEqual(zeros);
    expect(deriveDocumentStatusSummary([folder("empty", [])])).toEqual(zeros);
  });

  it("counts each document status including archived and excludes folders from the total", () => {
    const tree: TreeNode[] = [
      doc("d-1", "draft"),
      doc("d-2", "submitted"),
      doc("d-3", "changes_requested"),
      doc("d-4", "approved"),
      doc("d-5", "archived"),
    ];

    expect(deriveDocumentStatusSummary(tree)).toEqual({
      total: 5,
      draft: 1,
      submitted: 1,
      changesRequested: 1,
      approved: 1,
      archived: 1,
    });
  });

  it("recurses through nested folders at any depth", () => {
    const tree: TreeNode[] = [
      doc("root-draft", "draft"),
      folder("f-1", [
        doc("submitted-1", "submitted"),
        folder("f-2", [
          doc("approved-1", "approved"),
          doc("approved-2", "approved"),
        ]),
      ]),
      folder("f-3", [doc("archived-1", "archived")]),
    ];

    expect(deriveDocumentStatusSummary(tree)).toEqual({
      total: 5,
      draft: 1,
      submitted: 1,
      changesRequested: 0,
      approved: 2,
      archived: 1,
    });
  });
});
