import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  MineWorkspaceRow,
  WorkspaceCoreDto,
} from "@/api/adapters/workspaces";

vi.mock("@/api/adapters/workspaces", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/workspaces")>();
  return { ...actual, listMineWorkspaceRows: vi.fn() };
});

import { listMineWorkspaceRows } from "@/api/adapters/workspaces";
import { getDashboardWorkspaces } from "./dashboard";

const makeRow = (
  id: string,
  status: WorkspaceCoreDto["status"] | undefined,
): MineWorkspaceRow => ({
  membershipId: `m-${id}`,
  role: "OWNER",
  workspace: {
    id,
    name: `Workspace ${id}`,
    description: "Research group",
    icon: null,
    type: "professional",
    status: status as WorkspaceCoreDto["status"],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-06-01T12:00:00.000Z",
  },
  memberCount: 2,
  documentCount: 3,
  taskCount: 4,
  recentMembers: [{ id: "u-1", fullName: "Jane Doe" }],
});

describe("getDashboardWorkspaces", () => {
  beforeEach(() => {
    vi.mocked(listMineWorkspaceRows).mockReset();
  });

  it("maps explicit active and archived workspace statuses", async () => {
    vi.mocked(listMineWorkspaceRows).mockResolvedValue([
      makeRow("ws-active", "active"),
      makeRow("ws-archived", "archived"),
    ]);

    const result = await getDashboardWorkspaces();

    expect(result.map((workspace) => [workspace.id, workspace.status])).toEqual([
      ["ws-active", "active"],
      ["ws-archived", "archived"],
    ]);
  });

  it("defaults a missing workspace status to active", async () => {
    vi.mocked(listMineWorkspaceRows).mockResolvedValue([
      makeRow("ws-legacy", undefined),
    ]);

    const [result] = await getDashboardWorkspaces();

    expect(result.status).toBe("active");
  });
});
