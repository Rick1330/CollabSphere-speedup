import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WorkspaceHome } from "./workspace-home";
import type { WorkspaceForSidebar } from "./workspace-sidebar";
import { getDocumentTree, type TreeNode } from "@/api/adapters/documents";
import { listTasksMap, type TaskDetail } from "@/api/adapters/tasks";
import { fetchWorkspaceActivityPaginated } from "@/api/adapters/activity";

vi.mock("@/api/adapters/documents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/documents")>();
  return { ...actual, getDocumentTree: vi.fn() };
});

vi.mock("@/api/adapters/tasks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/tasks")>();
  return { ...actual, listTasksMap: vi.fn() };
});

vi.mock("@/api/adapters/activity", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/activity")>();
  return { ...actual, fetchWorkspaceActivityPaginated: vi.fn() };
});

type WorkspaceProp = WorkspaceForSidebar & {
  memberCount: number;
  documentCount?: number;
};

const makeWorkspace = (overrides: Partial<WorkspaceProp> = {}): WorkspaceProp => ({
  id: "ws-1",
  name: "Alpha Team",
  description: "Research group",
  icon: "📁",
  type: "professional",
  roleLabel: "Workspace owner",
  status: "active",
  permissions: {
    canCreateContent: true,
    canEditSettings: true,
    canViewAnalytics: true,
  },
  memberCount: 1,
  ...overrides,
});

const stubTask = {
  id: "t-1",
  title: "Existing task",
  status: "todo",
  priority: "medium",
  assignee: null,
} as unknown as TaskDetail;

const renderHome = (workspace = makeWorkspace()) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <WorkspaceHome workspace={workspace} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

describe("WorkspaceHome — Get started checklist", () => {
  beforeEach(() => {
    vi.mocked(getDocumentTree).mockReset().mockResolvedValue([]);
    vi.mocked(listTasksMap).mockReset().mockResolvedValue({});
    vi.mocked(fetchWorkspaceActivityPaginated).mockReset().mockResolvedValue({
      data: { items: [] },
      meta: { pagination: { page: 1, pageSize: 8, totalItems: 0, totalPages: 1 } },
    });
  });

  it("shows the checklist with creation CTAs for a fresh workspace", async () => {
    renderHome();

    const checklist = await screen.findByRole("region", { name: "Get started" });
    expect(within(checklist).getByText("1 of 4 done")).toBeInTheDocument();
    const bar = within(checklist).getByRole("progressbar", {
      name: "Onboarding progress",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "4");

    expect(
      within(checklist).getByText("Create your workspace"),
    ).toHaveTextContent("(done)");
    expect(
      within(checklist).getByRole("link", { name: "New document" }),
    ).toHaveAttribute("href", "/w/ws-1/documents/new");
    expect(
      within(checklist).getByRole("link", { name: "New task" }),
    ).toHaveAttribute("href", "/w/ws-1/tasks/new");
    expect(
      within(checklist).getByRole("link", { name: "Invite" }),
    ).toHaveAttribute("href", "/w/ws-1/members");

    // The checklist is still shown after the home queries settle.
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(await screen.findByText("No activity recorded yet")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Get started" })).toBeInTheDocument();
  });

  it("hides the checklist once documents, tasks and members exist", async () => {
    vi.mocked(getDocumentTree).mockResolvedValue([
      {
        type: "document",
        id: "d-1",
        title: "Existing doc",
        status: "draft",
        updatedAt: new Date().toISOString(),
      },
    ]);
    vi.mocked(listTasksMap).mockResolvedValue({ "t-1": stubTask });
    renderHome(makeWorkspace({ memberCount: 2 }));

    expect(await screen.findByText("Existing doc")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Get started" }),
      ).not.toBeInTheDocument();
    });
  });

  it("hides the checklist in an archived workspace even when steps are pending", async () => {
    renderHome(makeWorkspace({ status: "archived" }));

    expect(screen.getByText("This workspace is archived")).toBeInTheDocument();
    expect(await screen.findByText("No activity recorded yet")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });

  it("does not render the checklist while the document and task queries are pending", async () => {
    let resolveTree!: (value: TreeNode[]) => void;
    let resolveTasks!: (value: Record<string, TaskDetail>) => void;
    vi.mocked(getDocumentTree).mockReturnValue(
      new Promise<TreeNode[]>((resolve) => {
        resolveTree = resolve;
      }),
    );
    vi.mocked(listTasksMap).mockReturnValue(
      new Promise<Record<string, TaskDetail>>((resolve) => {
        resolveTasks = resolve;
      }),
    );
    renderHome();

    expect(await screen.findByText("Loading documents…")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      resolveTree([]);
      resolveTasks({});
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      await screen.findByRole("region", { name: "Get started" }),
    ).toBeInTheDocument();
  });

  it("hides the checklist when the workspace reports zero members", async () => {
    renderHome(makeWorkspace({ memberCount: 0 }));

    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });
});

describe("WorkspaceHome — shared overview tree query", () => {
  const workspaceId = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    vi.mocked(getDocumentTree).mockReset().mockResolvedValue([]);
    vi.mocked(listTasksMap).mockReset().mockResolvedValue({});
    vi.mocked(fetchWorkspaceActivityPaginated).mockReset().mockResolvedValue({
      data: { items: [] },
      meta: { pagination: { page: 1, pageSize: 8, totalItems: 0, totalPages: 1 } },
    });
  });

  it("fetches the document tree once when academic progress shares the overview tree query", async () => {
    renderHome(makeWorkspace({ id: workspaceId, type: "academic" }));

    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(await screen.findByText("Nothing waiting")).toBeInTheDocument();
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
  });
});

describe("WorkspaceHome — overview query errors", () => {
  beforeEach(() => {
    vi.mocked(getDocumentTree).mockReset().mockResolvedValue([]);
    vi.mocked(listTasksMap).mockReset().mockResolvedValue({});
    vi.mocked(fetchWorkspaceActivityPaginated).mockReset().mockResolvedValue({
      data: { items: [] },
      meta: { pagination: { page: 1, pageSize: 8, totalItems: 0, totalPages: 1 } },
    });
  });

  it("shows a documents error when the tree query fails, keeps other panels working, and recovers on retry", async () => {
    vi.mocked(getDocumentTree)
      .mockRejectedValueOnce(new Error("tree boom"))
      .mockResolvedValueOnce([]);
    renderHome();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load documents");
    expect(screen.queryByText("Couldn't load tasks")).not.toBeInTheDocument();
    expect(screen.queryByText("Couldn't load activity")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load workspace analytics"),
    ).not.toBeInTheDocument();

    // Unaffected tasks and activity panels keep showing their normal states.
    expect(await screen.findByText("No tasks assigned")).toBeInTheDocument();
    expect(await screen.findByText("No activity recorded yet")).toBeInTheDocument();

    // Documents empty state, checklist and analytics are suppressed while errored.
    expect(screen.queryByText("No documents yet")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Workspace pulse" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).not.toBeInTheDocument();
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(
      await screen.findByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("region", { name: "Get started" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("No tasks assigned")).toBeInTheDocument();
    // Retry refetches only the failed tree query.
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(1);
  });

  it("shows a tasks error when the tasks query fails, keeps other panels working, and recovers on retry", async () => {
    vi.mocked(listTasksMap)
      .mockRejectedValueOnce(new Error("tasks boom"))
      .mockResolvedValueOnce({});
    renderHome();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load tasks");
    expect(screen.queryByText("Couldn't load documents")).not.toBeInTheDocument();
    expect(screen.queryByText("Couldn't load activity")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load workspace analytics"),
    ).not.toBeInTheDocument();

    // Unaffected documents and activity panels keep showing their normal states.
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(await screen.findByText("No activity recorded yet")).toBeInTheDocument();

    // Tasks empty state, checklist and analytics are suppressed while errored.
    expect(screen.queryByText("No tasks assigned")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Workspace pulse" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).not.toBeInTheDocument();
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Workspace pulse" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText("No tasks assigned")).toBeInTheDocument();
    expect(
      await screen.findByRole("region", { name: "Get started" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("No documents yet")).toBeInTheDocument();
    // Retry refetches only the failed tasks query.
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(1);
  });

  it("shows an activity error without affecting documents, tasks, analytics or checklist, and retries only activity", async () => {
    vi.mocked(fetchWorkspaceActivityPaginated)
      .mockRejectedValueOnce(new Error("activity boom"))
      .mockResolvedValueOnce({
        data: { items: [] },
        meta: { pagination: { page: 1, pageSize: 8, totalItems: 0, totalPages: 1 } },
      });
    renderHome();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load activity");
    expect(screen.queryByText("Couldn't load documents")).not.toBeInTheDocument();
    expect(screen.queryByText("Couldn't load tasks")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load workspace analytics"),
    ).not.toBeInTheDocument();

    // Other panels, analytics and checklist are unaffected.
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(await screen.findByText("No tasks assigned")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Workspace pulse" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No tasks yet. Task status will be summarised here once work begins.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("No activity recorded yet")).not.toBeInTheDocument();
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("No activity recorded yet")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Workspace pulse" }),
    ).toBeInTheDocument();
    // Retry refetches only the failed activity query.
    expect(vi.mocked(fetchWorkspaceActivityPaginated)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listTasksMap)).toHaveBeenCalledTimes(1);
  });

  it("keeps academic-progress error handling without analytics duplication when the shared tree query fails", async () => {
    const workspaceId = "11111111-1111-4111-8111-111111111111";
    vi.mocked(getDocumentTree).mockRejectedValue(new Error("tree boom"));
    renderHome(makeWorkspace({ id: workspaceId, type: "academic" }));

    expect(
      await screen.findByText(/Couldn.t load document status for this workspace/),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Couldn't load documents"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load workspace analytics"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Workspace pulse" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("No documents yet")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    // Shared query key dedupes the home + academic progress fetch.
    expect(vi.mocked(getDocumentTree)).toHaveBeenCalledTimes(1);
  });
});
