import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { DashboardKpiBand } from "./dashboard-kpi-band";
import type { DashboardWorkspaceSummary } from "@/api/adapters/dashboard";

const makeWorkspace = (
  overrides: Partial<DashboardWorkspaceSummary> = {},
): DashboardWorkspaceSummary => ({
  id: "ws-1",
  name: "Alpha Team",
  description: "Research group",
  type: "professional",
  docs: 4,
  tasks: 2,
  memberCount: 3,
  recentMembers: [{ id: "u-1", fullName: "Jane Doe" }],
  role: "OWNER",
  roleLabel: "Workspace owner",
  lastAccessedAt: "2026-06-01T12:00:00.000Z",
  ...overrides,
});

/** StatCard exposes an accessible group named by its label. */
const tileForLabel = (label: string) =>
  screen.getByRole("group", { name: label });

describe("DashboardKpiBand", () => {
  it("renders a busy loading skeleton with no KPI values while loading", () => {
    render(<DashboardKpiBand state="loading" workspaces={[]} />);

    const region = screen.getByRole("region", { name: "Workspace overview" });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Workspaces")).not.toBeInTheDocument();
    expect(screen.queryByText("Documents")).not.toBeInTheDocument();
    expect(screen.queryByText("Tasks")).not.toBeInTheDocument();
    expect(screen.queryByText("Members")).not.toBeInTheDocument();
  });

  it("sums workspace, document, task and membership counts across loaded workspaces", () => {
    render(
      <DashboardKpiBand
        state="loaded"
        workspaces={[
          makeWorkspace({ id: "ws-1", docs: 4, tasks: 2, memberCount: 3 }),
          makeWorkspace({ id: "ws-2", docs: 1, tasks: 5, memberCount: 2 }),
        ]}
      />,
    );

    const region = screen.getByRole("region", { name: "Workspace overview" });
    expect(region).not.toHaveAttribute("aria-busy", "true");

    const workspacesTile = within(region).getByRole("group", {
      name: "Workspaces",
    });
    expect(within(workspacesTile).getByText("2")).toBeInTheDocument();
    expect(within(workspacesTile).getByText("active workspaces")).toBeInTheDocument();

    const documentsTile = tileForLabel("Documents");
    expect(within(documentsTile).getByText("5")).toBeInTheDocument();
    expect(
      within(documentsTile).getByText("across your workspaces"),
    ).toBeInTheDocument();

    const tasksTile = tileForLabel("Tasks");
    expect(within(tasksTile).getByText("7")).toBeInTheDocument();
    expect(
      within(tasksTile).getByText("tracked across workspaces"),
    ).toBeInTheDocument();

    const membersTile = tileForLabel("Members");
    expect(within(membersTile).getByText("5")).toBeInTheDocument();
    expect(within(membersTile).getByText("total memberships")).toBeInTheDocument();
  });

  it("uses the singular workspace helper for a single loaded workspace", () => {
    render(
      <DashboardKpiBand state="loaded" workspaces={[makeWorkspace()]} />,
    );

    const workspacesTile = tileForLabel("Workspaces");
    expect(within(workspacesTile).getByText("1")).toBeInTheDocument();
    expect(within(workspacesTile).getByText("active workspace")).toBeInTheDocument();
  });

  it("excludes archived workspaces from every KPI sum", () => {
    render(
      <DashboardKpiBand
        state="loaded"
        workspaces={[
          makeWorkspace({ id: "ws-1", docs: 4, tasks: 2, memberCount: 3 }),
          makeWorkspace({
            id: "ws-archived",
            status: "archived",
            docs: 90,
            tasks: 80,
            memberCount: 70,
          }),
          makeWorkspace({ id: "ws-2", docs: 1, tasks: 5, memberCount: 2 }),
        ]}
      />,
    );

    expect(within(tileForLabel("Workspaces")).getByText("2")).toBeInTheDocument();
    expect(within(tileForLabel("Documents")).getByText("5")).toBeInTheDocument();
    expect(within(tileForLabel("Tasks")).getByText("7")).toBeInTheDocument();
    expect(within(tileForLabel("Members")).getByText("5")).toBeInTheDocument();
  });

  it("renders nothing when every loaded workspace is archived", () => {
    const result = render(
      <DashboardKpiBand
        state="loaded"
        workspaces={[
          makeWorkspace({ id: "ws-1", status: "archived", docs: 10 }),
          makeWorkspace({ id: "ws-2", status: "archived", tasks: 4 }),
        ]}
      />,
    );

    expect(result.container).toBeEmptyDOMElement();
  });

  it("renders nothing for error and empty states", () => {
    const errorResult = render(
      <DashboardKpiBand state="error" workspaces={[makeWorkspace()]} />,
    );
    expect(errorResult.container).toBeEmptyDOMElement();
    errorResult.unmount();

    const emptyResult = render(
      <DashboardKpiBand state="empty" workspaces={[]} />,
    );
    expect(emptyResult.container).toBeEmptyDOMElement();
    emptyResult.unmount();

    const loadedEmptyResult = render(
      <DashboardKpiBand state="loaded" workspaces={[]} />,
    );
    expect(loadedEmptyResult.container).toBeEmptyDOMElement();
  });
});
