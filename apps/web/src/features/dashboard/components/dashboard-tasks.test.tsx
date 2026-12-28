import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardTasks } from "./dashboard-tasks";
import {
  getDashboardTasks,
  type DashboardTask,
} from "@/api/adapters/dashboard";

vi.mock("@/api/adapters/dashboard", () => ({
  getDashboardTasks: vi.fn(),
}));

const makeTask = (overrides: Partial<DashboardTask> = {}): DashboardTask => ({
  id: "t-1",
  title: "Ship the release",
  workspaceId: "ws-1",
  workspaceName: "Alpha Team",
  priority: "high",
  status: "in_progress",
  ...overrides,
});

const renderTasks = () =>
  render(
    <MemoryRouter>
      <DashboardTasks />
    </MemoryRouter>,
  );

describe("DashboardTasks", () => {
  beforeEach(() => {
    vi.mocked(getDashboardTasks).mockReset();
  });

  it("links each task row to /w/<workspaceId>/tasks/<taskId>", async () => {
    vi.mocked(getDashboardTasks).mockResolvedValue([
      makeTask({
        id: "t-42",
        workspaceId: "ws-9",
        title: "Ship the release",
        workspaceName: "Beta Team",
      }),
    ]);
    renderTasks();

    const row = await screen.findByRole("link", { name: /Ship the release/ });
    expect(row).toHaveAttribute("href", "/w/ws-9/tasks/t-42");
    expect(row).toHaveTextContent("Beta Team");
  });

  it("omits the View all link when 8 or fewer tasks are returned", async () => {
    const tasks = Array.from({ length: 8 }, (_, i) =>
      makeTask({ id: `t-${i + 1}`, title: `Task ${i + 1}` }),
    );
    vi.mocked(getDashboardTasks).mockResolvedValue(tasks);
    renderTasks();

    expect(await screen.findByRole("link", { name: /Task 1\b/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /View all assigned tasks/ }),
    ).not.toBeInTheDocument();
  });

  it("links View all assigned tasks to the first task's workspace when more than 8 tasks exist", async () => {
    const tasks = [
      makeTask({ id: "t-1", workspaceId: "ws-first", title: "First task" }),
      ...Array.from({ length: 8 }, (_, i) =>
        makeTask({
          id: `t-${i + 2}`,
          workspaceId: "ws-other",
          title: `Other task ${i + 2}`,
        }),
      ),
    ];
    vi.mocked(getDashboardTasks).mockResolvedValue(tasks);
    renderTasks();

    expect(await screen.findByRole("link", { name: /First task/ })).toBeInTheDocument();
    const viewAll = screen.getByRole("link", { name: /View all assigned tasks/ });
    expect(viewAll).toHaveAttribute("href", "/w/ws-first/tasks");
    // Only the first 8 rows are rendered.
    expect(screen.queryByRole("link", { name: /Other task 9/ })).not.toBeInTheDocument();
  });

  it("renders the empty state when no tasks are assigned", async () => {
    vi.mocked(getDashboardTasks).mockResolvedValue([]);
    renderTasks();

    expect(await screen.findByText("No tasks assigned to you")).toBeInTheDocument();
  });

  it("renders the error state and retries on Try again", async () => {
    vi.mocked(getDashboardTasks)
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce([
        makeTask({ id: "t-retry", title: "Recovered task" }),
      ]);
    renderTasks();

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load tasks");
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(await screen.findByRole("link", { name: /Recovered task/ })).toHaveAttribute(
      "href",
      "/w/ws-1/tasks/t-retry",
    );
  });
});
