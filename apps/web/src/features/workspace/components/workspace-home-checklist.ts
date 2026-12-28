import type { GetStartedItem } from "@/components/shared/get-started-checklist";

export interface ChecklistInput {
  base: string;
  canCreate: boolean;
  canEditSettings: boolean;
  hasDocuments: boolean;
  hasTasks: boolean;
  hasTeammates: boolean;
}

export function buildChecklistItems({
  base,
  canCreate,
  canEditSettings,
  hasDocuments,
  hasTasks,
  hasTeammates,
}: ChecklistInput): GetStartedItem[] {
  const items: GetStartedItem[] = [
    { id: "workspace", label: "Create your workspace", done: true },
  ];
  if (hasDocuments || canCreate) {
    items.push({
      id: "document",
      label: "Write your first document",
      done: hasDocuments,
      href: `${base}/documents/new`,
      ctaLabel: "New document",
    });
  }
  if (hasTasks || canCreate) {
    items.push({
      id: "task",
      label: "Create your first task",
      done: hasTasks,
      href: `${base}/tasks/new`,
      ctaLabel: "New task",
    });
  }
  if (hasTeammates || canEditSettings) {
    items.push({
      id: "invite",
      label: "Invite a teammate",
      done: hasTeammates,
      href: `${base}/members`,
      ctaLabel: "Invite",
    });
  }
  return items;
}

export function shouldShowChecklist({
  status,
  memberCount,
  queriesSettled,
  items,
}: {
  status: "active" | "archived";
  memberCount: number;
  queriesSettled: boolean;
  items: GetStartedItem[];
}): boolean {
  if (status === "archived" || !queriesSettled || memberCount <= 0) return false;
  return items.some((item) => !item.done);
}
