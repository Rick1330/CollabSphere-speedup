import { Bell, LayoutGrid, Plus, Settings, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface QuickAction {
  to: string;
  label: string;
  icon: LucideIcon;
}

const CREATE_ACTION: QuickAction = {
  to: "/workspaces/new",
  label: "New workspace",
  icon: Plus,
};

const BASE_ACTIONS: QuickAction[] = [
  { to: "/workspaces", label: "Workspaces", icon: LayoutGrid },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
];

interface DashboardQuickActionsProps {
  showCreateWorkspace: boolean;
}

export const DashboardQuickActions = ({
  showCreateWorkspace,
}: DashboardQuickActionsProps) => {
  const actions = showCreateWorkspace
    ? [CREATE_ACTION, ...BASE_ACTIONS]
    : BASE_ACTIONS;

  return (
    <nav aria-label="Quick actions" className="mt-5 flex flex-wrap items-center gap-2">
      {actions.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] text-xs font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-border-strong)] hover:text-[var(--app-text)] transition-colors"
        >
          <Icon className="h-3.5 w-3.5 text-[var(--app-text-tertiary)]" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
};
