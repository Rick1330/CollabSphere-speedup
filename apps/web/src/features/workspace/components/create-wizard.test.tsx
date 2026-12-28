import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import {
  createWorkspace,
  listMineWorkspaceRows,
  type MineWorkspaceRow,
  type WorkspaceCoreDto,
} from "@/api/adapters/workspaces";
import {
  listWorkspaceTemplatesStrict,
  type TemplateCategory,
  type WorkspaceTemplate,
} from "@/api/adapters/templates";
import { CreateWorkspaceWizard } from "./create-wizard";

vi.mock("@/api/adapters/templates", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/templates")>();
  return {
    ...actual,
    listWorkspaceTemplatesStrict: vi.fn(),
  };
});

vi.mock("@/api/adapters/workspaces", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/adapters/workspaces")>();
  return {
    ...actual,
    createWorkspace: vi.fn(),
    listMineWorkspaceRows: vi.fn(),
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const RouterLocationProbe = ({ onChange }: { onChange: (pathname: string) => void }) => {
  const location = useLocation();
  onChange(location.pathname);
  return null;
};

const makeTemplate = (
  overrides: Partial<WorkspaceTemplate> & Pick<WorkspaceTemplate, "id" | "name" | "category">,
): WorkspaceTemplate => ({
  description: `${overrides.name} description`,
  tagline: `${overrides.name} tagline`,
  preview: {
    folders: [],
    documents: [],
    taskColumns: [],
    settings: {
      submissionWorkflowEnabled: false,
      roleLabel: "MEMBER",
      ownerRoleLabel: "Owner",
    },
  },
  ...overrides,
});

const sprintBoard = makeTemplate({
  id: "tpl-sprint",
  name: "Sprint Board",
  description: "Plan and ship sprints",
  category: "professional",
  tagline: "Sprint cadence",
  preview: {
    folders: ["Product", "Engineering"],
    documents: [
      { title: "Roadmap", folder: "Product" },
      { title: "Sprint spec", folder: "Engineering" },
    ],
    taskColumns: ["Todo", "Doing", "Done"],
    settings: {
      submissionWorkflowEnabled: false,
      roleLabel: "Builder",
      ownerRoleLabel: "Workspace owner",
    },
  },
});

const productLaunch = makeTemplate({
  id: "tpl-launch",
  name: "Product Launch",
  description: "Launch checklist and go-to-market docs",
  category: "professional",
  tagline: "Launch playbook",
  preview: {
    folders: ["Launch"],
    documents: [{ title: "Launch plan", folder: "Launch" }],
    taskColumns: ["Backlog", "In progress", "Shipped"],
    settings: {
      submissionWorkflowEnabled: false,
      roleLabel: "Builder",
      ownerRoleLabel: "Workspace owner",
    },
  },
});

const thesisStructure = makeTemplate({
  id: "tpl-thesis",
  name: "Thesis Structure",
  description: "Chapters, sources, and review gates",
  category: "academic",
  tagline: "Supervised thesis",
  preview: {
    folders: ["Chapters", "Sources"],
    documents: [
      { title: "Abstract", folder: "Chapters" },
      { title: "Literature Review", folder: "Chapters" },
    ],
    taskColumns: ["Backlog", "Writing", "Review"],
    settings: {
      submissionWorkflowEnabled: true,
      roleLabel: "Student",
      ownerRoleLabel: "Supervisor",
    },
  },
});

const personalNotes = makeTemplate({
  id: "tpl-personal",
  name: "Personal Notes",
  description: "A lightweight personal space",
  category: "general",
  tagline: "Personal starter",
  preview: {
    folders: ["Notes"],
    documents: [{ title: "Scratchpad", folder: "Notes" }],
    taskColumns: ["Todo", "Doing", "Done"],
    settings: {
      submissionWorkflowEnabled: false,
      roleLabel: "Member",
      ownerRoleLabel: "You",
    },
  },
});

const templatesByCategory: Record<TemplateCategory, WorkspaceTemplate[]> = {
  professional: [sprintBoard, productLaunch],
  academic: [thesisStructure],
  general: [],
};

const makeCreatedWorkspace = (name: string, id = "ws-new"): WorkspaceCoreDto => ({
  id,
  name,
  description: null,
  icon: null,
  type: "professional",
  status: "active",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

const makeWorkspaceRow = (name: string): MineWorkspaceRow => ({
  membershipId: `mem-${name}`,
  role: "OWNER" as MineWorkspaceRow["role"],
  workspace: {
    id: `ws-${name}`,
    name,
    description: null,
    icon: null,
    type: "professional",
    status: "active",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  memberCount: 1,
  documentCount: 0,
  taskCount: 0,
  recentMembers: [],
});

const renderWizard = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/workspaces/new"]}>
        <Routes>
          <Route path="/workspaces/new" element={<CreateWorkspaceWizard />} />
          <Route path="/w/:workspaceId" element={<div>workspace-home-stub</div>} />
          <Route path="/workspaces" element={<div>workspaces-stub</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const nameInput = () => screen.getByLabelText("Workspace name");
const continueButton = () => screen.getByRole("button", { name: /^Continue$/ });

async function goToTypeStep(name = "Alpha") {
  fireEvent.change(nameInput(), { target: { value: name } });
  fireEvent.click(continueButton());
  await screen.findByRole("heading", { name: "Choose a workspace type" });
}

async function selectTypeAndContinue(typeLabel: string) {
  fireEvent.click(screen.getByRole("radio", { name: typeLabel }));
  fireEvent.click(continueButton());
  await screen.findByRole("heading", { name: "Pick a starting point" });
}

async function goToReviewWithTemplate(name = "Alpha", typeLabel = "Professional") {
  await goToTypeStep(name);
  await selectTypeAndContinue(typeLabel);
  fireEvent.click(await screen.findByRole("radio", { name: "Sprint Board" }));
  fireEvent.click(continueButton());
  await screen.findByRole("heading", { name: "Review and create" });
}

let scrollToSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.mocked(listWorkspaceTemplatesStrict)
    .mockReset()
    .mockImplementation(async (category) => templatesByCategory[category] ?? []);
  vi.mocked(listMineWorkspaceRows).mockReset().mockResolvedValue([]);
  vi.mocked(createWorkspace).mockReset();
  vi.mocked(toast.success).mockReset();
});

afterEach(() => {
  cleanup();
  scrollToSpy.mockRestore();
});

describe("CreateWorkspaceWizard — Step 1 Details", () => {
  it("validates the name on blur, wires aria attributes, and submits with Enter", async () => {
    renderWizard();
    const input = nameInput();

    expect(continueButton()).toBeDisabled();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input.getAttribute("aria-describedby")).toContain("ws-name-hint");
    expect(input.getAttribute("aria-describedby")).toContain("ws-name-count");

    fireEvent.blur(input);
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a workspace name.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain("ws-name-error");

    fireEvent.change(input, { target: { value: "ab" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use at least 3 characters.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(continueButton()).toBeDisabled();

    fireEvent.change(input, { target: { value: "abc" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input.getAttribute("aria-describedby")).not.toContain("ws-name-error");
    expect(screen.getByText("3/60")).toBeInTheDocument();
    expect(continueButton()).toBeEnabled();

    const form = input.closest("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);
    expect(
      await screen.findByRole("heading", { name: "Choose a workspace type" }),
    ).toBeInTheDocument();
  });

  it("keeps description optional (max 280) and icon picker buttons pressed-aware", async () => {
    renderWizard();

    const description = screen.getByLabelText(/Description/);
    expect(description).toHaveAttribute("maxLength", "280");
    expect(description).not.toBeRequired();
    expect(description).toHaveAttribute("aria-describedby", "ws-desc-hint");
    fireEvent.change(description, { target: { value: "Hello" } });
    expect(screen.getByText("5/280")).toBeInTheDocument();

    const iconButtons = screen.getAllByRole("button", { name: /^Use .+ icon$/ });
    expect(iconButtons).toHaveLength(10);

    const iconInput = screen.getByLabelText(/^Icon/);
    expect(iconInput).toHaveAttribute("maxLength", "12");

    const rocket = screen.getByRole("button", { name: "Use 🚀 icon" });
    expect(rocket).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(rocket);
    expect(rocket).toHaveAttribute("aria-pressed", "true");
    expect(iconInput).toHaveValue("🚀");
    expect(screen.getByRole("button", { name: "Remove icon" })).toBeInTheDocument();

    fireEvent.change(iconInput, { target: { value: "📦" } });
    expect(iconInput).toHaveValue("📦");
    expect(rocket).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Use 📦 icon" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.change(iconInput, { target: { value: "📦📦" } });
    expect(iconInput).toHaveValue("📦");

    fireEvent.change(iconInput, { target: { value: "🧠" } });
    expect(iconInput).toHaveValue("🧠");
    expect(screen.getByRole("button", { name: "Use 🧠 icon" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Description and icon are optional; a valid name alone enables Continue.
    fireEvent.change(nameInput(), { target: { value: "Alpha" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove icon" }));
    expect(iconInput).toHaveValue("");
    expect(continueButton()).toBeEnabled();
  });

  it("warns about duplicate workspace names case-insensitively", async () => {
    vi.mocked(listMineWorkspaceRows).mockResolvedValue([makeWorkspaceRow("Alpha Team")]);
    renderWizard();
    const input = nameInput();

    fireEvent.change(input, { target: { value: "  alpha TEAM  " } });
    const warning = await screen.findByText("You already have a workspace with this name.");
    expect(warning).toHaveAttribute("role", "status");
    expect(input.getAttribute("aria-describedby")).toContain("ws-name-warning");

    fireEvent.change(input, { target: { value: "Beta" } });
    expect(
      screen.queryByText("You already have a workspace with this name."),
    ).not.toBeInTheDocument();
    expect(input.getAttribute("aria-describedby")).not.toContain("ws-name-warning");
  });

  it("updates the sidebar summary as the wizard advances", async () => {
    renderWizard();
    const aside = screen.getByText("New workspace").closest("aside");
    expect(aside).not.toBeNull();
    expect(within(aside!).getAllByText("Not set")).toHaveLength(3);
    expect(
      within(aside!).getByText(
        "Four short steps. You can rename the workspace and update its details later.",
      ),
    ).toBeInTheDocument();

    fireEvent.change(nameInput(), { target: { value: "  Alpha Team  " } });
    expect(within(aside!).getByText("Alpha Team")).toBeInTheDocument();

    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    fireEvent.click(screen.getByRole("radio", { name: "Academic" }));
    expect(within(aside!).getByText("Academic")).toBeInTheDocument();
    expect(within(aside!).getByText("No template")).toBeInTheDocument();

    await selectTypeAndContinue("Academic");
    fireEvent.click(await screen.findByRole("radio", { name: "Thesis Structure" }));
    expect(within(aside!).getByText("Thesis Structure")).toBeInTheDocument();
  });

  it("Cancel links to /workspaces and navigates there", async () => {
    renderWizard();
    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).toHaveAttribute("href", "/workspaces");
    fireEvent.click(cancel);
    expect(await screen.findByText("workspaces-stub")).toBeInTheDocument();
  });
});

describe("CreateWorkspaceWizard — Step 2 Type", () => {
  it("shows three type radios, resolves counts, and does not auto-advance on select", async () => {
    renderWizard();
    await goToTypeStep();

    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Professional" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Academic" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "General" })).toBeInTheDocument();
    expect(continueButton()).toBeDisabled();

    expect(await screen.findByText("2 templates")).toBeInTheDocument();
    expect(screen.getByText("1 template")).toBeInTheDocument();
    expect(screen.getByText("0 templates")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Academic" }));
    expect(screen.getByRole("radio", { name: "Academic" })).toBeChecked();
    expect(
      screen.getByRole("heading", { name: "Choose a workspace type" }),
    ).toBeInTheDocument();
    expect(continueButton()).toBeEnabled();
  });

  it("shows pending placeholders until template counts resolve", async () => {
    const resolvers: Array<() => void> = [];
    vi.mocked(listWorkspaceTemplatesStrict).mockImplementation(
      (category) =>
        new Promise((resolve) => {
          resolvers.push(() => resolve(templatesByCategory[category] ?? []));
        }),
    );
    renderWizard();
    await goToTypeStep();

    expect(screen.getAllByText("…")).toHaveLength(3);
    await act(async () => {
      for (const resolve of resolvers) resolve();
    });
    expect(await screen.findByText("2 templates")).toBeInTheDocument();
    expect(screen.getByText("1 template")).toBeInTheDocument();
    expect(screen.queryByText("…")).not.toBeInTheDocument();
  });

  it("hides template counts when the counts query fails", async () => {
    vi.mocked(listWorkspaceTemplatesStrict).mockRejectedValue(new Error("counts down"));
    renderWizard();
    await goToTypeStep();

    expect(await screen.findByRole("radio", { name: "Academic" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("…")).not.toBeInTheDocument();
    });
    expect(screen.queryByText(/^\d+ templates?$/)).not.toBeInTheDocument();
    expect(screen.queryByText("0 templates")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Academic" }));
    expect(continueButton()).toBeEnabled();
  });

  it("clears the selected template when the type changes", async () => {
    renderWizard();
    await goToTypeStep();
    await selectTypeAndContinue("Professional");

    fireEvent.click(await screen.findByRole("radio", { name: "Sprint Board" }));
    expect(continueButton()).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    await selectTypeAndContinue("Academic");

    expect(await screen.findByRole("radio", { name: "Thesis Structure" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Thesis Structure" })).not.toBeChecked();
    expect(screen.queryByRole("radio", { name: "Sprint Board" })).not.toBeInTheDocument();
    expect(continueButton()).toBeDisabled();
  });
});

describe("CreateWorkspaceWizard — Step 3 Template", () => {
  it("shows a loading skeleton while templates are pending", async () => {
    let resolveTemplates!: (value: WorkspaceTemplate[]) => void;
    renderWizard();
    await goToTypeStep();
    // Let the counts query settle first so resetting the loader only affects
    // the template-list query under test.
    expect(await screen.findByText("2 templates")).toBeInTheDocument();
    vi.mocked(listWorkspaceTemplatesStrict)
      .mockReset()
      .mockImplementation(
        () =>
          new Promise<WorkspaceTemplate[]>((resolve) => {
            resolveTemplates = resolve;
          }),
      );
    await selectTypeAndContinue("Professional");

    expect(await screen.findByText("Loading templates…")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading templates…");

    await act(async () => {
      resolveTemplates([sprintBoard]);
    });
    expect(await screen.findByRole("radio", { name: "Sprint Board" })).toBeInTheDocument();
    expect(screen.queryByText("Loading templates…")).not.toBeInTheDocument();
  });

  it("shows the error state and retries the template request", async () => {
    renderWizard();
    await goToTypeStep();
    expect(await screen.findByText("2 templates")).toBeInTheDocument();

    // Reset after counts settle so only the template-list request fails.
    vi.mocked(listWorkspaceTemplatesStrict)
      .mockReset()
      .mockRejectedValue(new Error("catalog down"));
    await selectTypeAndContinue("Professional");

    await screen.findByText("Templates didn't load");
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("Templates didn't load")).toBeInTheDocument();
    expect(
      within(alert).getByRole("button", { name: "Continue without a template" }),
    ).toBeInTheDocument();

    // Reset again before retry so the spy assertion proves the retry itself
    // re-invokes the loader (not the earlier failed request).
    vi.mocked(listWorkspaceTemplatesStrict)
      .mockReset()
      .mockResolvedValue([sprintBoard]);
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("radio", { name: "Sprint Board" })).toBeInTheDocument();
    expect(listWorkspaceTemplatesStrict).toHaveBeenCalledWith("professional");
  });

  it("continues without a template to review and submits a blank workspace", async () => {
    vi.mocked(createWorkspace).mockResolvedValue(makeCreatedWorkspace("Alpha", "ws-blank"));
    renderWizard();
    await goToTypeStep("  Alpha  ");
    expect(await screen.findByText("2 templates")).toBeInTheDocument();
    vi.mocked(listWorkspaceTemplatesStrict)
      .mockReset()
      .mockRejectedValue(new Error("catalog down"));
    await selectTypeAndContinue("Professional");

    await screen.findByText("Templates didn't load");
    fireEvent.click(screen.getByRole("button", { name: "Continue without a template" }));
    const heading = await screen.findByRole("heading", { name: "Review and create" });
    const form = heading.closest("form");
    expect(form).not.toBeNull();
    expect(within(form!).getByText("No template")).toBeInTheDocument();
    expect(
      within(form!).getByText(/No template selected\. We'll create an empty workspace/),
    ).toBeInTheDocument();
    expect(within(form!).getByText("You · Owner")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    expect(await screen.findByText("workspace-home-stub")).toBeInTheDocument();
    expect(vi.mocked(createWorkspace)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(createWorkspace).mock.calls[0]?.[0]).toEqual({
      name: "Alpha",
      description: undefined,
      icon: undefined,
      type: "professional",
      templateId: undefined,
    });
    expect(toast.success).toHaveBeenCalledWith(`"Alpha" is ready`, {
      description: "An empty workspace, ready for you to shape.",
    });
  });

  it("shows the empty state and lets the user continue with a blank workspace", async () => {
    renderWizard();
    await goToTypeStep();
    expect(await screen.findByText("1 template")).toBeInTheDocument();
    vi.mocked(listWorkspaceTemplatesStrict).mockReset().mockResolvedValue([]);
    await selectTypeAndContinue("Academic");

    expect(await screen.findByText("No templates for Academic yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue with a blank workspace" }));

    const heading = await screen.findByRole("heading", { name: "Review and create" });
    const form = heading.closest("form");
    expect(within(form!).getByText("No template")).toBeInTheDocument();
  });

  it("renders template cards as radios and keeps Continue disabled until one is selected", async () => {
    renderWizard();
    await goToTypeStep();
    await selectTypeAndContinue("Professional");

    expect(await screen.findByRole("radio", { name: "Sprint Board" })).not.toBeChecked();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(continueButton()).toBeDisabled();
    expect(screen.getByText("2 folders")).toBeInTheDocument();
    expect(screen.getByText("2 starter docs")).toBeInTheDocument();
    expect(screen.getAllByText("3 task columns")).toHaveLength(2);

    fireEvent.click(screen.getByRole("radio", { name: "Sprint Board" }));
    expect(screen.getByRole("radio", { name: "Sprint Board" })).toBeChecked();
    expect(
      screen.getByRole("heading", { name: "Pick a starting point" }),
    ).toBeInTheDocument();
    expect(continueButton()).toBeEnabled();
  });

  it("previews template structure in a dialog and Use this template selects and advances", async () => {
    renderWizard();
    await goToTypeStep();
    await selectTypeAndContinue("Professional");
    await screen.findByRole("radio", { name: "Product Launch" });

    fireEvent.click(screen.getByRole("button", { name: "Preview Product Launch" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("professional template")).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "Product Launch" })).toBeInTheDocument();
    expect(
      within(dialog).getByText("Launch checklist and go-to-market docs"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Launch")).toBeInTheDocument();
    expect(within(dialog).getByText("Launch plan")).toBeInTheDocument();
    expect(within(dialog).getByText("in Launch")).toBeInTheDocument();
    expect(within(dialog).getByText("Backlog")).toBeInTheDocument();
    expect(within(dialog).getByText("In progress")).toBeInTheDocument();
    expect(within(dialog).getByText("Shipped")).toBeInTheDocument();
    expect(within(dialog).getByText("Owner · Workspace owner")).toBeInTheDocument();
    expect(within(dialog).getByText("Member · Builder")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Direct publish — no submission review step."),
    ).toBeInTheDocument();

    // The Radix X close icon and the footer button both expose the accessible
    // name "Close"; target the footer button by its visible text instead of
    // relying on DOM position.
    const footerClose = within(dialog).getByText("Close", { selector: "button" });
    fireEvent.click(footerClose);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: "Pick a starting point" }),
    ).toBeInTheDocument();
    expect(continueButton()).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Preview Product Launch" }));
    const reopened = await screen.findByRole("dialog");
    fireEvent.click(within(reopened).getByRole("button", { name: "Use this template" }));

    const heading = await screen.findByRole("heading", { name: "Review and create" });
    const form = heading.closest("form");
    expect(within(form!).getByText("Product Launch")).toBeInTheDocument();
    expect(
      within(form!).getByText(/1 folder · 1 starter document · 3 task columns/),
    ).toBeInTheDocument();
  });
});

describe("CreateWorkspaceWizard — Step 4 Review and create", () => {
  it("shows all entered data, template preview, owner role, and creates the workspace", async () => {
    vi.mocked(createWorkspace).mockResolvedValue(makeCreatedWorkspace("My Thesis", "ws-42"));
    renderWizard();

    fireEvent.change(nameInput(), { target: { value: "My Thesis" } });
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: "A study of things" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Use 🎓 icon" }));
    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    await selectTypeAndContinue("Academic");

    fireEvent.click(await screen.findByRole("radio", { name: "Thesis Structure" }));
    fireEvent.click(continueButton());
    const heading = await screen.findByRole("heading", { name: "Review and create" });
    const form = heading.closest("form");
    expect(form).not.toBeNull();

    expect(within(form!).getByText("My Thesis")).toBeInTheDocument();
    expect(within(form!).getByText("A study of things")).toBeInTheDocument();
    expect(within(form!).getByText("🎓")).toBeInTheDocument();
    expect(within(form!).getByText("Academic")).toBeInTheDocument();
    expect(within(form!).getByText("Thesis Structure")).toBeInTheDocument();
    expect(
      within(form!).getByText(/2 folders · 2 starter documents · 3 task columns/),
    ).toBeInTheDocument();
    expect(within(form!).getByText("You · Supervisor")).toBeInTheDocument();
    expect(within(form!).getByRole("button", { name: "Edit name" })).toBeInTheDocument();
    expect(within(form!).getByRole("button", { name: "Edit type" })).toBeInTheDocument();
    expect(within(form!).getByRole("button", { name: "Edit template" })).toBeInTheDocument();

    const section = within(form!)
      .getByRole("heading", { name: "What you'll get" })
      .closest("section");
    expect(section).not.toBeNull();
    expect(within(section!).getAllByText("Chapters").length).toBeGreaterThanOrEqual(1);
    expect(within(section!).getByText("Sources")).toBeInTheDocument();
    expect(within(section!).getByText("Abstract")).toBeInTheDocument();
    expect(within(section!).getByText("Literature Review")).toBeInTheDocument();
    expect(within(section!).getByText("Submission workflow enabled")).toBeInTheDocument();

    expect(
      within(section!).getByRole("group", { name: "2 folders" }),
    ).toBeInTheDocument();
    expect(
      within(section!).getByRole("group", { name: "2 documents" }),
    ).toBeInTheDocument();
    expect(
      within(section!).getByRole("group", { name: "3 task columns" }),
    ).toBeInTheDocument();

    const aside = screen.getByText("New workspace").closest("aside");
    expect(within(aside!).getByText("My Thesis")).toBeInTheDocument();
    expect(within(aside!).getByText("Academic")).toBeInTheDocument();
    expect(within(aside!).getByText("Thesis Structure")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    expect(await screen.findByText("workspace-home-stub")).toBeInTheDocument();
    expect(vi.mocked(createWorkspace)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(createWorkspace).mock.calls[0]?.[0]).toEqual({
      name: "My Thesis",
      description: "A study of things",
      icon: "🎓",
      type: "academic",
      templateId: "tpl-thesis",
    });
    expect(toast.success).toHaveBeenCalledWith(`"My Thesis" is ready`, {
      description: "Includes 2 folders and 2 starter documents.",
    });
  });

  it("renders the owner row as just You when ownerRoleLabel is You", async () => {
    renderWizard();
    await goToTypeStep();
    expect(await screen.findByText("0 templates")).toBeInTheDocument();
    vi.mocked(listWorkspaceTemplatesStrict).mockReset().mockResolvedValue([personalNotes]);
    await selectTypeAndContinue("General");

    fireEvent.click(await screen.findByRole("radio", { name: "Personal Notes" }));
    fireEvent.click(continueButton());
    const heading = await screen.findByRole("heading", { name: "Review and create" });
    const form = heading.closest("form");
    expect(form).not.toBeNull();

    expect(within(form!).getByText("Owner")).toBeInTheDocument();
    const ownerValue = within(form!).getByText("You");
    expect(ownerValue.tagName).toBe("DD");
    expect(within(form!).queryByText(/^You ·/)).not.toBeInTheDocument();
  });

  it("Edit buttons jump to the right step and Back/Cancel navigate correctly", async () => {
    renderWizard();
    await goToReviewWithTemplate();

    fireEvent.click(screen.getByRole("button", { name: "Edit name" }));
    await screen.findByRole("heading", { name: "Name your workspace" });
    expect(nameInput()).toHaveValue("Alpha");

    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    expect(screen.getByRole("radio", { name: "Professional" })).toBeChecked();

    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Pick a starting point" });
    expect(await screen.findByRole("radio", { name: "Sprint Board" })).toBeChecked();

    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Review and create" });

    fireEvent.click(screen.getByRole("button", { name: "Edit type" }));
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Pick a starting point" });
    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Review and create" });

    fireEvent.click(screen.getByRole("button", { name: "Edit template" }));
    await screen.findByRole("heading", { name: "Pick a starting point" });
    expect(await screen.findByRole("radio", { name: "Sprint Board" })).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByRole("heading", { name: "Name your workspace" });

    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Choose a workspace type" });
    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Pick a starting point" });
    fireEvent.click(continueButton());
    await screen.findByRole("heading", { name: "Review and create" });

    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).toHaveAttribute("href", "/workspaces");
    fireEvent.click(cancel);
    expect(await screen.findByText("workspaces-stub")).toBeInTheDocument();
  });

  it("shows Creating workspace… and disables submit while the request is in flight", async () => {
    let resolveCreate!: (value: WorkspaceCoreDto) => void;
    vi.mocked(createWorkspace).mockReturnValue(
      new Promise<WorkspaceCoreDto>((resolve) => {
        resolveCreate = resolve;
      }),
    );
    renderWizard();
    await goToReviewWithTemplate();

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    const creating = await screen.findByRole("button", { name: /Creating workspace/ });
    expect(creating).toBeDisabled();
    expect(creating).toHaveAttribute("aria-busy", "true");

    fireEvent.click(creating);
    expect(vi.mocked(createWorkspace)).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveCreate(makeCreatedWorkspace("Alpha", "ws-99"));
    });
    expect(await screen.findByText("workspace-home-stub")).toBeInTheDocument();
    expect(vi.mocked(createWorkspace)).toHaveBeenCalledTimes(1);
  });

  it("disables Back, Cancel, and Edit buttons while create is in flight", async () => {
    let resolveCreate!: (value: WorkspaceCoreDto) => void;
    vi.mocked(createWorkspace).mockReturnValue(
      new Promise<WorkspaceCoreDto>((resolve) => {
        resolveCreate = resolve;
      }),
    );
    renderWizard();
    await goToReviewWithTemplate();
    expect(screen.getByRole("link", { name: "Workspaces" })).toHaveAttribute(
      "href",
      "/workspaces",
    );

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    const creating = await screen.findByRole("button", { name: /Creating workspace/ });
    expect(creating).toBeDisabled();
    expect(creating).toHaveAttribute("aria-busy", "true");

    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Cancel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Workspaces" })).not.toBeInTheDocument();
    expect(
      screen.getByText("Workspaces", { selector: 'span[aria-disabled="true"]' }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit name" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit type" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit template" })).toBeDisabled();

    await act(async () => {
      resolveCreate(makeCreatedWorkspace("Alpha", "ws-55"));
    });
    expect(await screen.findByText("workspace-home-stub")).toBeInTheDocument();
  });

  it("ignores a create result that resolves after the wizard unmounts", async () => {
    let resolveCreate!: (value: WorkspaceCoreDto) => void;
    vi.mocked(createWorkspace).mockReturnValue(
      new Promise<WorkspaceCoreDto>((resolve) => {
        resolveCreate = resolve;
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    let currentPath = "";
    const App = ({ showWizard }: { showWizard: boolean }) => (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/workspaces/new"]}>
          <RouterLocationProbe
            onChange={(pathname) => {
              currentPath = pathname;
            }}
          />
          <Routes>
            <Route
              path="/workspaces/new"
              element={showWizard ? <CreateWorkspaceWizard /> : <div>wizard-unmounted</div>}
            />
            <Route path="/w/:workspaceId" element={<div>workspace-home-stub</div>} />
            <Route path="/workspaces" element={<div>workspaces-stub</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    const { rerender } = render(<App showWizard />);
    await goToReviewWithTemplate();

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    await screen.findByRole("button", { name: /Creating workspace/ });
    rerender(<App showWizard={false} />);
    expect(screen.getByText("wizard-unmounted")).toBeInTheDocument();

    await act(async () => {
      resolveCreate(makeCreatedWorkspace("Alpha", "ws-orphan"));
    });

    expect(toast.success).not.toHaveBeenCalled();
    expect(currentPath).toBe("/workspaces/new");
    expect(screen.queryByText("workspace-home-stub")).not.toBeInTheDocument();
  });

  it("renders a mapped server error alert, switches submit to Retry, and retries", async () => {
    vi.mocked(createWorkspace)
      .mockRejectedValueOnce(new ApiError(409, "conflict", undefined, "WORKSPACE_NAME_CONFLICT"))
      .mockResolvedValueOnce(makeCreatedWorkspace("Alpha", "ws-7"));
    renderWizard();
    await goToReviewWithTemplate();

    fireEvent.click(screen.getByRole("button", { name: /Create workspace/ }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("We couldn't create the workspace")).toBeInTheDocument();
    expect(
      within(alert).getByText(
        "You already have a workspace with this name. Pick a different name or open the existing one from Workspaces.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Retry/ }));
    expect(await screen.findByText("workspace-home-stub")).toBeInTheDocument();
    expect(vi.mocked(createWorkspace)).toHaveBeenCalledTimes(2);
  });
});
