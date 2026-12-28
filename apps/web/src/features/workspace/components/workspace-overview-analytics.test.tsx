import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { TreeNode } from "@/api/adapters/documents";
import { WorkspaceOverviewAnalytics } from "./workspace-overview-analytics";
import type { TaskLike } from "./workspace-overview-metrics";

const doc = (
  id: string,
  status: "draft" | "submitted" | "changes_requested" | "approved" | "archived",
): TreeNode => ({
  type: "document",
  id,
  title: `Doc ${id}`,
  status,
  updatedAt: "2026-06-01T12:00:00.000Z",
});

interface Options {
  workspaceId?: string;
  workspaceType?: "professional" | "academic" | "general";
  tasks?: Record<string, TaskLike>;
  tree?: TreeNode[];
  canViewAnalytics?: boolean;
}

const renderAnalytics = ({
  workspaceId = "ws-1",
  workspaceType = "professional",
  tasks = {},
  tree = [],
  canViewAnalytics = false,
}: Options = {}) =>
  render(
    <MemoryRouter>
      <WorkspaceOverviewAnalytics
        workspaceId={workspaceId}
        workspaceType={workspaceType}
        tasks={tasks}
        tree={tree}
        canViewAnalytics={canViewAnalytics}
      />
    </MemoryRouter>,
  );

/** StatCard exposes an accessible group named by its label. */
const tileForLabel = (label: string) =>
  screen.getByRole("group", { name: label });

/** Each legend list item renders its label and numeric count as text. */
const expectLegend = (
  listName: string,
  expected: Array<[label: string, count: number]>,
) => {
  const legend = screen.getByRole("list", { name: listName });
  expect(within(legend).getAllByRole("listitem")).toHaveLength(expected.length);
  for (const [label, count] of expected) {
    const labelNode = within(legend).getByText(label);
    const item = labelNode.closest("li");
    expect(item).not.toBeNull();
    expect(within(item!).getByText(String(count))).toBeInTheDocument();
  }
};

describe("WorkspaceOverviewAnalytics", () => {
  it("renders task KPI tiles and an accessible status legend from the task map", () => {
    renderAnalytics({
      tasks: {
        "t-1": { status: "todo", dueDate: "2020-01-01T00:00:00.000Z" },
        "t-2": { status: "in_progress" },
        "t-3": { status: "in_review" },
        "t-4": { status: "done" },
        "t-5": { status: "backlog" },
      },
    });

    expect(
      screen.getByRole("heading", { level: 2, name: "Workspace pulse" }),
    ).toBeInTheDocument();
    expect(screen.getByText("5 total")).toBeInTheDocument();

    const totalTile = tileForLabel("Total tasks");
    expect(within(totalTile).getByText("5")).toBeInTheDocument();

    const openTile = tileForLabel("Open");
    expect(within(openTile).getByText("3")).toBeInTheDocument();
    expect(within(openTile).getByText("not done")).toBeInTheDocument();

    const overdueTile = tileForLabel("Overdue");
    expect(within(overdueTile).getByText("1")).toBeInTheDocument();
    expect(within(overdueTile).getByText("past due")).toBeInTheDocument();

    const doneTile = tileForLabel("Done");
    expect(within(doneTile).getByText("1")).toBeInTheDocument();
    expect(within(doneTile).getByText("20% complete")).toBeInTheDocument();

    expectLegend("Task status distribution", [
      ["To do", 1],
      ["In progress", 1],
      ["In review", 1],
      ["Done", 1],
      ["Backlog", 1],
    ]);
  });

  it("shows an on-track helper and 50% completion when half the work is done", () => {
    renderAnalytics({
      tasks: {
        "t-1": { status: "done" },
        "t-2": { status: "todo" },
      },
    });

    const overdueTile = tileForLabel("Overdue");
    expect(within(overdueTile).getByText("0")).toBeInTheDocument();
    expect(within(overdueTile).getByText("on track")).toBeInTheDocument();

    const doneTile = tileForLabel("Done");
    expect(within(doneTile).getByText("1")).toBeInTheDocument();
    expect(within(doneTile).getByText("50% complete")).toBeInTheDocument();
  });

  it("shows the empty hint instead of zero-filled tiles when there are no tasks", () => {
    renderAnalytics({ tasks: {} });

    expect(
      screen.getByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Total tasks")).not.toBeInTheDocument();
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
    expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    expect(screen.queryByText("0 total")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Task status distribution" }),
    ).not.toBeInTheDocument();
  });

  it("renders document status counts for a non-academic workspace with documents", () => {
    renderAnalytics({
      workspaceType: "professional",
      tree: [
        doc("d-1", "draft"),
        doc("d-2", "submitted"),
        doc("d-3", "submitted"),
        doc("d-4", "changes_requested"),
        doc("d-5", "approved"),
        doc("d-6", "approved"),
        doc("d-7", "approved"),
        doc("d-8", "archived"),
      ],
    });

    expect(
      screen.getByRole("heading", { level: 3, name: "Document status" }),
    ).toBeInTheDocument();
    expect(screen.getByText("8 docs")).toBeInTheDocument();
    expectLegend("Document status distribution", [
      ["Draft", 1],
      ["Submitted", 2],
      ["Changes", 1],
      ["Approved", 3],
      ["Archived", 1],
    ]);
  });

  it("hides the document status card for an academic workspace even with documents", () => {
    renderAnalytics({
      workspaceType: "academic",
      tree: [doc("d-1", "approved"), doc("d-2", "draft")],
    });

    expect(screen.queryByText("Document status")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Document status distribution" }),
    ).not.toBeInTheDocument();
  });

  it("hides the document status card for non-academic workspaces with no documents", () => {
    renderAnalytics({
      workspaceType: "professional",
      tree: [{ type: "folder", id: "f-1", name: "Empty", children: [] }],
    });

    expect(screen.queryByText("Document status")).not.toBeInTheDocument();
  });

  it("shows the View analytics link only when the viewer can see analytics", () => {
    const { unmount } = renderAnalytics({
      workspaceId: "ws-42",
      canViewAnalytics: true,
    });
    expect(screen.getByRole("link", { name: "View analytics" })).toHaveAttribute(
      "href",
      "/w/ws-42/analytics",
    );
    unmount();

    renderAnalytics({ workspaceId: "ws-42", canViewAnalytics: false });
    expect(
      screen.queryByRole("link", { name: "View analytics" }),
    ).not.toBeInTheDocument();
  });
});
