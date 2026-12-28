import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { StrictMode } from "react";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DashboardContent } from "./dashboard-content";
import {
  getDashboardWorkspaces,
  getDashboardTasks,
  getDashboardActivity,
  type DashboardWorkspaceSummary,
} from "@/api/adapters/dashboard";
import { fetchMyPendingInvitations } from "@/api/adapters/invitations";
import { authSession } from "@/lib/auth-session";

vi.mock("@/api/adapters/dashboard", () => ({
  getDashboardWorkspaces: vi.fn(),
  getDashboardTasks: vi.fn(),
  getDashboardActivity: vi.fn(),
}));

vi.mock("@/api/adapters/invitations", () => ({
  fetchMyPendingInvitations: vi.fn(),
  acceptMyPendingInvitation: vi.fn(),
}));

const makeSummary = (
  overrides: Partial<DashboardWorkspaceSummary> = {},
): DashboardWorkspaceSummary => ({
  id: "ws-1",
  name: "Alpha Team",
  description: "Research group",
  type: "professional",
  docs: 0,
  tasks: 0,
  memberCount: 1,
  recentMembers: [{ id: "u-1", fullName: "Jane Doe" }],
  role: "OWNER",
  roleLabel: "Workspace owner",
  lastAccessedAt: new Date().toISOString(),
  ...overrides,
});

const signInAs = (role: "OWNER" | "MEMBER" | "VIEWER") => {
  authSession.signIn("u-1", {
    user: {
      id: "u-1",
      email: "jane@test.com",
      fullName: "Jane Doe",
      globalRole: "USER",
      defaultWorkspaceRole: role,
      defaultWorkspaceType: "professional",
    },
  });
};

const renderDashboard = async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let result: ReturnType<typeof render> | undefined;
  // Render and flush the initial adapter promises inside one async act so the
  // async state updates settle without act() warnings.
  await act(async () => {
    result = render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <DashboardContent user={{ fullName: "Jane Doe" }} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await Promise.resolve();
    await Promise.resolve();
  });
  return result!;
};

const linkHrefs = () =>
  screen.getAllByRole("link").map((el) => el.getAttribute("href"));

describe("DashboardContent — Get started checklist", () => {
  beforeEach(() => {
    authSession.signOut();
    vi.mocked(getDashboardWorkspaces).mockReset();
    vi.mocked(getDashboardTasks).mockReset().mockResolvedValue([]);
    vi.mocked(getDashboardActivity).mockReset().mockResolvedValue([]);
    vi.mocked(fetchMyPendingInvitations).mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    // Unmount before signing out so useSyncExternalStore updates happen outside
    // a mounted tree (avoids act warnings on the auth session listener).
    cleanup();
    authSession.signOut();
  });

  it("shows 4 steps with pending CTAs for a fresh workspace owned by an OWNER", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 0, tasks: 0, memberCount: 1, role: "OWNER" }),
    ]);
    await renderDashboard();

    const checklist = await screen.findByRole("region", { name: "Get started" });
    expect(
      within(checklist).getByRole("heading", { level: 2, name: "Get started" }),
    ).toBeInTheDocument();
    expect(within(checklist).getByText("1 of 4 done")).toBeInTheDocument();

    const bar = within(checklist).getByRole("progressbar", {
      name: "Onboarding progress",
    });
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "4");
    expect(bar).toHaveAttribute("aria-valuenow", "1");

    expect(
      within(checklist).getByText("Create your workspace"),
    ).toHaveTextContent("(done)");
    expect(
      within(checklist).getByText("Write your first document"),
    ).toBeInTheDocument();
    expect(
      within(checklist).getByText("Create your first task"),
    ).toBeInTheDocument();
    expect(within(checklist).getByText("Invite a teammate")).toBeInTheDocument();

    expect(
      within(checklist).getByRole("link", { name: "New document" }),
    ).toHaveAttribute("href", "/w/ws-1/documents/new");
    expect(
      within(checklist).getByRole("link", { name: "Open tasks" }),
    ).toHaveAttribute("href", "/w/ws-1/tasks");
    expect(
      within(checklist).getByRole("link", { name: "Invite" }),
    ).toHaveAttribute("href", "/w/ws-1/members");
  });

  it("omits the invite step for a MEMBER-role user on a fresh single-member workspace", async () => {
    signInAs("MEMBER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 0, tasks: 0, memberCount: 1, role: "MEMBER" }),
    ]);
    await renderDashboard();

    const checklist = await screen.findByRole("region", { name: "Get started" });
    expect(within(checklist).getByText("1 of 3 done")).toBeInTheDocument();
    expect(within(checklist).getByRole("progressbar")).toHaveAttribute(
      "aria-valuemax",
      "3",
    );
    expect(within(checklist).queryByText("Invite a teammate")).not.toBeInTheDocument();
    expect(
      within(checklist).queryByRole("link", { name: "Invite" }),
    ).not.toBeInTheDocument();
    expect(
      within(checklist).getByRole("link", { name: "New document" }),
    ).toHaveAttribute("href", "/w/ws-1/documents/new");
    expect(
      within(checklist).getByRole("link", { name: "Open tasks" }),
    ).toHaveAttribute("href", "/w/ws-1/tasks");
    expect(linkHrefs()).not.toContain("/w/ws-1/members");
  });

  it("does not render the checklist for a read-only viewer with an empty workspace", async () => {
    signInAs("VIEWER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 0, tasks: 0, memberCount: 1, role: "VIEWER" }),
    ]);
    await renderDashboard();

    expect(await screen.findByRole("link", { name: /Alpha Team/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Get started")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    // No create-document / invite CTA anywhere on the page.
    expect(linkHrefs()).not.toContain("/w/ws-1/documents/new");
    expect(linkHrefs()).not.toContain("/w/ws-1/members");
    expect(
      screen.queryByRole("link", { name: /New workspace/ }),
    ).not.toBeInTheDocument();
  });

  it("does not render the checklist when a non-readonly session has a VIEWER-role primary workspace and no progress", async () => {
    // Divergence: session default role is MEMBER (not read-only), but the
    // workspace summary reports VIEWER. No step is actionable and none beyond
    // the workspace step is done, so the checklist must not appear.
    signInAs("MEMBER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 0, tasks: 0, memberCount: 1, role: "VIEWER" }),
    ]);
    await renderDashboard();

    expect(
      await screen.findByRole("link", { name: /Alpha Team/ }),
    ).toHaveAttribute("href", "/w/ws-1");
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Get started")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(linkHrefs()).not.toContain("/w/ws-1/documents/new");
    expect(linkHrefs()).not.toContain("/w/ws-1/members");
  });

  it("shows the invite step as done (4 items) for a MEMBER-role user with teammates", async () => {
    signInAs("MEMBER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 0, tasks: 0, memberCount: 2, role: "MEMBER" }),
    ]);
    await renderDashboard();

    const checklist = await screen.findByRole("region", { name: "Get started" });
    expect(within(checklist).getByText("2 of 4 done")).toBeInTheDocument();
    const bar = within(checklist).getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuemax", "4");
    expect(bar).toHaveAttribute("aria-valuenow", "2");

    const inviteRow = within(checklist)
      .getByText("Invite a teammate")
      .closest("li");
    expect(inviteRow).not.toBeNull();
    expect(inviteRow).toHaveTextContent("Invite a teammate (done)");
    expect(within(inviteRow!).queryByRole("link")).not.toBeInTheDocument();

    expect(
      within(checklist).getByRole("link", { name: "New document" }),
    ).toHaveAttribute("href", "/w/ws-1/documents/new");
    expect(
      within(checklist).getByRole("link", { name: "Open tasks" }),
    ).toHaveAttribute("href", "/w/ws-1/tasks");
  });

  it("does not render the checklist when the primary workspace has completed every step", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 2, tasks: 3, memberCount: 2, role: "OWNER" }),
    ]);
    await renderDashboard();

    expect(await screen.findByRole("link", { name: /Alpha Team/ })).toHaveAttribute(
      "href",
      "/w/ws-1",
    );
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Get started")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("hides the checklist for a read-only viewer whose included steps are complete", async () => {
    signInAs("VIEWER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ docs: 1, tasks: 1, memberCount: 1, role: "VIEWER" }),
    ]);
    await renderDashboard();

    expect(await screen.findByRole("link", { name: /Alpha Team/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });

  it("shows the empty workspace state and no checklist when there are no workspaces", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([]);
    await renderDashboard();

    expect(
      await screen.findByText("You haven't joined any workspaces yet."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });

  it("shows the workspaces error state and no checklist when loading fails", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockRejectedValue(new Error("boom"));
    await renderDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load workspaces",
    );
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });
});

describe("DashboardContent — Quick actions and KPI band", () => {
  beforeEach(() => {
    authSession.signOut();
    vi.mocked(getDashboardWorkspaces).mockReset();
    vi.mocked(getDashboardTasks).mockReset().mockResolvedValue([]);
    vi.mocked(getDashboardActivity).mockReset().mockResolvedValue([]);
    vi.mocked(fetchMyPendingInvitations).mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    authSession.signOut();
  });

  it("renders quick action links with correct hrefs for a user who can create workspaces", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([makeSummary()]);
    await renderDashboard();

    const nav = await screen.findByRole("navigation", { name: "Quick actions" });
    expect(within(nav).getByRole("link", { name: "New workspace" })).toHaveAttribute(
      "href",
      "/workspaces/new",
    );
    expect(within(nav).getByRole("link", { name: "Workspaces" })).toHaveAttribute(
      "href",
      "/workspaces",
    );
    expect(within(nav).getByRole("link", { name: "Notifications" })).toHaveAttribute(
      "href",
      "/notifications",
    );
    expect(within(nav).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
  });

  it("omits New workspace from quick actions for a read-only viewer", async () => {
    signInAs("VIEWER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ role: "VIEWER" }),
    ]);
    await renderDashboard();

    const nav = await screen.findByRole("navigation", { name: "Quick actions" });
    expect(
      within(nav).queryByRole("link", { name: "New workspace" }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Workspaces" })).toHaveAttribute(
      "href",
      "/workspaces",
    );
    expect(within(nav).getByRole("link", { name: "Notifications" })).toHaveAttribute(
      "href",
      "/notifications",
    );
    expect(within(nav).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
  });

  it("renders the KPI band with summed counts once workspaces load", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({ id: "ws-1", name: "Alpha Team", docs: 4, tasks: 2, memberCount: 3 }),
      makeSummary({ id: "ws-2", name: "Beta Team", docs: 1, tasks: 5, memberCount: 2 }),
    ]);
    await renderDashboard();

    const band = await screen.findByRole("region", { name: "Workspace overview" });
    expect(band).not.toHaveAttribute("aria-busy", "true");
    const tileFor = (label: string) =>
      within(band).getByRole("group", { name: label });
    expect(within(tileFor("Workspaces")).getByText("2")).toBeInTheDocument();
    expect(within(tileFor("Documents")).getByText("5")).toBeInTheDocument();
    expect(within(tileFor("Tasks")).getByText("7")).toBeInTheDocument();
    expect(within(tileFor("Members")).getByText("5")).toBeInTheDocument();
  });

  it("suppresses the checklist when the primary workspace is archived", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({
        docs: 0,
        tasks: 0,
        memberCount: 1,
        role: "OWNER",
        status: "archived",
      }),
    ]);
    await renderDashboard();

    expect(
      await screen.findByRole("link", { name: /Alpha Team/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    // The only workspace is archived, so the active KPI band is hidden too.
    expect(
      screen.queryByRole("region", { name: "Workspace overview" }),
    ).not.toBeInTheDocument();
  });

  it("shows the checklist when the primary workspace is explicitly active", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([
      makeSummary({
        docs: 0,
        tasks: 0,
        memberCount: 1,
        role: "OWNER",
        status: "active",
      }),
    ]);
    await renderDashboard();

    expect(
      await screen.findByRole("region", { name: "Get started" }),
    ).toBeInTheDocument();
  });

  it("ignores a stale workspace response that resolves after a newer request", async () => {
    signInAs("OWNER");
    let resolveFirst!: (value: DashboardWorkspaceSummary[]) => void;
    let resolveSecond!: (value: DashboardWorkspaceSummary[]) => void;
    vi.mocked(getDashboardWorkspaces)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveSecond = resolve;
        }),
      );

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <DashboardContent user={{ fullName: "Jane Doe" }} />
          </MemoryRouter>
        </QueryClientProvider>
      </StrictMode>,
    );

    await waitFor(() => expect(getDashboardWorkspaces).toHaveBeenCalledTimes(2));

    await act(async () => {
      resolveSecond([makeSummary({ id: "ws-new", name: "New Team" })]);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      await screen.findByRole("link", { name: /New Team/ }),
    ).toBeInTheDocument();

    await act(async () => {
      resolveFirst([makeSummary({ id: "ws-old", name: "Old Team" })]);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("link", { name: /New Team/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Old Team/ }),
    ).not.toBeInTheDocument();
  });

  it("omits the KPI band when there are no workspaces", async () => {
    signInAs("OWNER");
    vi.mocked(getDashboardWorkspaces).mockResolvedValue([]);
    await renderDashboard();

    expect(
      await screen.findByText("You haven't joined any workspaces yet."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Workspace overview" }),
    ).not.toBeInTheDocument();
  });
});
