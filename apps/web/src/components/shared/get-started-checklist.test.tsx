import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GetStartedChecklist, type GetStartedItem } from "./get-started-checklist";

const renderChecklist = (items: GetStartedItem[], title?: string) =>
  render(
    <MemoryRouter>
      <GetStartedChecklist items={items} title={title} />
    </MemoryRouter>,
  );

describe("GetStartedChecklist", () => {
  const mixedItems: GetStartedItem[] = [
    { id: "workspace", label: "Create your workspace", done: true },
    {
      id: "document",
      label: "Write your first document",
      description: "Start with an outline.",
      done: false,
      href: "/w/ws-1/documents/new",
      ctaLabel: "New document",
    },
    {
      id: "task",
      label: "Create your first task",
      done: false,
      href: "/w/ws-1/tasks",
    },
  ];

  it("renders the title, progress text and progressbar ARIA attributes", () => {
    renderChecklist(mixedItems);

    expect(
      screen.getByRole("heading", { level: 2, name: "Get started" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Get started" })).toBeInTheDocument();
    expect(screen.getByText("1 of 3 done")).toBeInTheDocument();

    const bar = screen.getByRole("progressbar", { name: "Onboarding progress" });
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar.firstElementChild).toHaveStyle({ width: "33%" });
  });

  it("renders pending rows with CTA links (including href) and optional descriptions", () => {
    renderChecklist(mixedItems);

    const docRow = screen.getByText("Write your first document").closest("li");
    expect(docRow).not.toBeNull();
    expect(docRow).not.toHaveTextContent("(done)");
    expect(within(docRow!).getByText("Start with an outline.")).toBeInTheDocument();
    expect(
      within(docRow!).getByRole("link", { name: "New document" }),
    ).toHaveAttribute("href", "/w/ws-1/documents/new");

    const taskRow = screen.getByText("Create your first task").closest("li");
    expect(taskRow).not.toBeNull();
    expect(taskRow).not.toHaveTextContent("(done)");
    // No ctaLabel supplied → defaults to "Open".
    expect(within(taskRow!).getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/w/ws-1/tasks",
    );
  });

  it("marks done rows with sr-only (done) text and omits pending-only affordances", () => {
    renderChecklist([
      {
        id: "workspace",
        label: "Create your workspace",
        description: "should not render for a done row",
        done: true,
        href: "/w/ws-1",
        ctaLabel: "Go",
      },
    ]);

    expect(
      screen.getByRole("heading", { level: 2, name: "Get started" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 of 1 done")).toBeInTheDocument();

    const row = screen.getByText("Create your workspace").closest("li");
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent("Create your workspace (done)");
    expect(within(row!).getByText("(done)")).toBeInTheDocument();
    expect(within(row!).queryByRole("link")).not.toBeInTheDocument();
    expect(
      within(row!).queryByText("should not render for a done row"),
    ).not.toBeInTheDocument();

    const bar = screen.getByRole("progressbar", { name: "Onboarding progress" });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "1");
  });

  it("reports M of M done when every item is complete", () => {
    renderChecklist([
      { id: "workspace", label: "Create your workspace", done: true },
      { id: "document", label: "Write your first document", done: true },
    ]);

    expect(screen.getByText("2 of 2 done")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Onboarding progress" });
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar).toHaveAttribute("aria-valuemax", "2");
    expect(bar.firstElementChild).toHaveStyle({ width: "100%" });
    expect(screen.getAllByText("(done)")).toHaveLength(2);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("handles an empty item list without NaN progress", () => {
    renderChecklist([]);

    expect(screen.getByText("0 of 0 done")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Onboarding progress" });
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "0");
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    expect(bar.firstElementChild).toHaveStyle({ width: "0%" });
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("renders a custom title and omits the CTA link for a pending item without href", () => {
    renderChecklist([{ id: "invite", label: "Invite a teammate", done: false }], "Set up your team");

    expect(
      screen.getByRole("heading", { level: 2, name: "Set up your team" }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 of 1 done")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
