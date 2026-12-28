import type { GetStartedItem } from "@/components/shared/get-started-checklist";
import type { DashboardWorkspaceSummary } from "@/api/adapters/dashboard";
import type { SessionRole } from "@/lib/session-role";
import type { WorkspacesState } from "./use-dashboard-workspaces";

export interface DashboardChecklist {
  items: GetStartedItem[];
  show: boolean;
}

function canCreateContentFor(primary: DashboardWorkspaceSummary): boolean {
  return primary.role !== "VIEWER";
}

function canInviteFor(primary: DashboardWorkspaceSummary): boolean {
  return primary.role === "OWNER" || primary.role === "ADMIN";
}

function buildChecklistItems(
  primary: DashboardWorkspaceSummary,
  isReadOnly: boolean,
): GetStartedItem[] {
  const canCreateContent = !isReadOnly && canCreateContentFor(primary);
  const hasDocuments = primary.docs > 0;
  const hasTasks = primary.tasks > 0;
  const hasTeammates = primary.memberCount > 1;
  // Same predicate MemberList uses to show invite controls.
  const canInvite = canInviteFor(primary);

  const items: GetStartedItem[] = [
    { id: "workspace", label: "Create your workspace", done: true },
  ];

  if (hasDocuments || canCreateContent) {
    items.push({
      id: "document",
      label: "Write your first document",
      done: hasDocuments,
      href: `/w/${primary.id}/documents/new`,
      ctaLabel: "New document",
    });
  }
  if (hasTasks || canCreateContent) {
    items.push({
      id: "task",
      label: "Create your first task",
      done: hasTasks,
      href: `/w/${primary.id}/tasks`,
      ctaLabel: "Open tasks",
    });
  }
  if (hasTeammates || canInvite) {
    items.push({
      id: "invite",
      label: "Invite a teammate",
      done: hasTeammates,
      href: `/w/${primary.id}/members`,
      ctaLabel: "Invite",
    });
  }

  return items;
}

export function buildDashboardChecklist(
  workspaces: DashboardWorkspaceSummary[],
  state: WorkspacesState,
  sessionRole: SessionRole,
): DashboardChecklist {
  const primary = workspaces[0];
  if (!primary) return { items: [], show: false };

  const items = buildChecklistItems(primary, sessionRole.isReadOnly);
  // Archived workspaces don't accept new content; never surface onboarding
  // CTAs that target an archived primary workspace.
  const show =
    state === "loaded" &&
    primary.status !== "archived" &&
    items.some((item) => !item.done);

  return { items, show };
}
