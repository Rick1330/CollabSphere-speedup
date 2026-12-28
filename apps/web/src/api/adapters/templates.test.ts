import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/client", () => ({
  request: vi.fn(),
}));

import { request } from "@/api/client";
import { listWorkspaceTemplatesFromApi, listWorkspaceTemplatesStrict } from "./templates";

const workspaceContent = {
  structure: {
    workspace: {
      folders: [{ name: "Research" }],
      documents: [{ title: "Outline", folderKey: "Research" }],
      taskBoard: { columns: [{ name: "Todo" }] },
      defaults: {
        roleLabels: { MEMBER: "Student" },
        workspaceSettings: { submissionWorkflowEnabled: true },
      },
    },
  },
};

describe("listWorkspaceTemplatesFromApi", () => {
  beforeEach(() => {
    vi.mocked(request).mockReset();
  });

  it("filters legacy workspace template ids from API payload", async () => {
    vi.mocked(request).mockResolvedValue({
      data: {
        items: [
          {
            id: "academic-thesis",
            kind: "workspace",
            category: "academic",
            name: "Legacy thesis",
            description: "Old seed",
          },
          {
            id: "tpl_workspace_academic_senior_project_v1",
            kind: "workspace",
            category: "academic",
            name: "Senior Project",
            description: "Current catalog",
            content: workspaceContent,
          },
        ],
        total: 2,
      },
    });

    const templates = await listWorkspaceTemplatesFromApi("academic");
    expect(templates.map((t) => t.id)).toEqual(["tpl_workspace_academic_senior_project_v1"]);
    expect(templates[0]?.name).toBe("Senior Project");
  });

  it("returns an empty list when the request fails", async () => {
    vi.mocked(request).mockRejectedValue(new Error("network down"));

    await expect(listWorkspaceTemplatesFromApi("academic")).resolves.toEqual([]);
  });

  it("parses ownerRoleLabel from defaults.roleLabels.OWNER and falls back to Owner", async () => {
    vi.mocked(request).mockResolvedValue({
      data: {
        items: [
          {
            id: "tpl_workspace_academic_supervisor_v1",
            kind: "workspace",
            category: "academic",
            name: "Supervised Thesis",
            description: "Has an OWNER label",
            content: {
              structure: {
                workspace: {
                  defaults: {
                    roleLabels: { MEMBER: "Student", OWNER: " Supervisor " },
                  },
                },
              },
            },
          },
          {
            id: "tpl_workspace_academic_plain_v1",
            kind: "workspace",
            category: "academic",
            name: "Plain Thesis",
            description: "No OWNER label",
            content: {
              structure: {
                workspace: {
                  defaults: {
                    roleLabels: { MEMBER: "Student" },
                  },
                },
              },
            },
          },
          {
            id: "tpl_workspace_academic_blank_v1",
            kind: "workspace",
            category: "academic",
            name: "Blank labels",
            description: "Whitespace OWNER label",
            content: {
              structure: {
                workspace: {
                  defaults: {
                    roleLabels: { OWNER: "   " },
                  },
                },
              },
            },
          },
        ],
        total: 3,
      },
    });

    const templates = await listWorkspaceTemplatesFromApi("academic");
    expect(templates.map((t) => t.preview.settings.ownerRoleLabel)).toEqual([
      "Supervisor",
      "Owner",
      "Owner",
    ]);
  });
});

describe("listWorkspaceTemplatesStrict", () => {
  beforeEach(() => {
    vi.mocked(request).mockReset();
  });

  it("rejects when the request fails instead of returning an empty list", async () => {
    const failure = new Error("network down");
    vi.mocked(request).mockRejectedValue(failure);

    await expect(listWorkspaceTemplatesStrict("academic")).rejects.toBe(failure);
  });

  it("returns mapped templates for a successful response", async () => {
    vi.mocked(request).mockResolvedValue({
      data: {
        items: [
          {
            id: "tpl_workspace_professional_delivery_v1",
            kind: "workspace",
            category: "professional",
            name: "Delivery",
            description: "Ship work",
            content: {
              structure: {
                workspace: {
                  folders: [{ name: "Discovery" }],
                  documents: [{ title: "Brief", folderKey: "Discovery" }],
                  taskBoard: { columns: [{ name: "Todo" }, { name: "Done" }] },
                  defaults: {
                    roleLabels: { MEMBER: "Builder", OWNER: "Workspace owner" },
                    workspaceSettings: { submissionWorkflowEnabled: false },
                  },
                },
              },
            },
          },
        ],
        total: 1,
      },
    });

    const templates = await listWorkspaceTemplatesStrict("professional");
    expect(templates).toHaveLength(1);
    expect(templates[0]).toMatchObject({
      id: "tpl_workspace_professional_delivery_v1",
      name: "Delivery",
      category: "professional",
      preview: {
        folders: ["Discovery"],
        documents: [{ title: "Brief", folder: "Discovery" }],
        taskColumns: ["Todo", "Done"],
        settings: {
          submissionWorkflowEnabled: false,
          roleLabel: "Builder",
          ownerRoleLabel: "Workspace owner",
        },
      },
    });
  });
});
