import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardWorkspaces } from "./dashboard-workspaces";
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
  memberCount: 1,
  recentMembers: [{ id: "u-1", fullName: "Jane Doe" }],
  role: "OWNER",
  roleLabel: "Workspace owner",
  lastAccessedAt: new Date().toISOString(),
  ...overrides,
});

type RenderOptions = {
  state?: "loading" | "loaded" | "empty" | "error";
  workspaces?: DashboardWorkspaceSummary[];
  loadError?: unknown;
  onRetry?: () => void;
};

const renderWorkspaces = ({
  state = "loaded",
  workspaces = [makeWorkspace()],
  loadError,
  onRetry = vi.fn(),
}: RenderOptions = {}) =>
  render(
    <MemoryRouter>
      <DashboardWorkspaces
        state={state}
        workspaces={workspaces}
        loadError={loadError}
        onRetry={onRetry}
      />
    </MemoryRouter>,
  );

/** Extract the three stat labels ("4 docs", "1 task", "0 members") from a workspace card. */
const statTexts = (card: HTMLElement): string[] =>
  Array.from(card.querySelectorAll("span"))
    .map((span) => (span.textContent ?? "").replace(/\s+/g, " ").trim())
    .filter((text) => /^\d+ \S+$/.test(text));

describe("DashboardWorkspaces", () => {
  it("renders loaded workspace cards linking to /w/:id with pluralized stats", () => {
    renderWorkspaces({
      workspaces: [makeWorkspace({ docs: 1, tasks: 1, memberCount: 1 })],
    });

    const card = screen.getByRole("link", { name: /Alpha Team/ });
    expect(card).toHaveAttribute("href", "/w/ws-1");
    expect(within(card).getByText("Alpha Team")).toBeInTheDocument();
    expect(within(card).getByText("Research group")).toBeInTheDocument();
    expect(statTexts(card)).toEqual(["1 doc", "1 task", "1 member"]);
  });

  it("uses the plural label for 0 members and for counts greater than 1", () => {
    renderWorkspaces({
      workspaces: [makeWorkspace({ docs: 4, tasks: 2, memberCount: 0 })],
    });

    const card = screen.getByRole("link", { name: /Alpha Team/ });
    expect(statTexts(card)).toEqual(["4 docs", "2 tasks", "0 members"]);
  });

  it("caps the rendered card grid at six workspaces and links to /workspaces", () => {
    const workspaces = Array.from({ length: 8 }, (_, i) =>
      makeWorkspace({ id: `ws-${i + 1}`, name: `Workspace ${i + 1}` }),
    );
    renderWorkspaces({ workspaces });

    expect(screen.getByRole("link", { name: /Workspace 1/ })).toHaveAttribute(
      "href",
      "/w/ws-1",
    );
    expect(screen.getByRole("link", { name: /Workspace 6/ })).toHaveAttribute(
      "href",
      "/w/ws-6",
    );
    expect(screen.queryByRole("link", { name: /Workspace 7/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Workspace 8/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View all/ })).toHaveAttribute(
      "href",
      "/workspaces",
    );
  });

  it("renders the empty-state copy and create-workspace link", () => {
    renderWorkspaces({ state: "empty", workspaces: [] });

    expect(
      screen.getByText("You haven't joined any workspaces yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Create one or ask your team lead for an invitation."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Create workspace/ })).toHaveAttribute(
      "href",
      "/workspaces/new",
    );
  });

  it("renders the error state and calls onRetry when Try again is clicked", () => {
    const onRetry = vi.fn();
    renderWorkspaces({
      state: "error",
      workspaces: [],
      loadError: new Error("boom"),
      onRetry,
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load workspaces");
    expect(screen.getByText("boom")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders a busy loading state without cards or empty copy", () => {
    const { container } = renderWorkspaces({ state: "loading", workspaces: [] });

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByRole("link", { name: /Alpha Team/ })).not.toBeInTheDocument();
    expect(
      screen.queryByText("You haven't joined any workspaces yet."),
    ).not.toBeInTheDocument();
  });
});
