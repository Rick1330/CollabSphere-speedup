import { NavLink, Link } from "react-router-dom";
import {
  ArrowLeft,
  Lock,
  Plus,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getWorkspaceNavItems } from "./workspace-nav-items";
import { useQuery } from "@tanstack/react-query";
import { request } from "@/api/client";
import { parseApiListEnvelope } from "@/api/client/envelope";
import { collectDocumentsFromTree, getDocumentTree } from "@/api/adapters/documents";

export interface WorkspaceForSidebar {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  type: "professional" | "academic" | "general";
  role?: "OWNER" | "ADMIN" | "MANAGER" | "MEMBER" | "VIEWER";
  roleLabel: string;
  status: "active" | "archived";
  permissions: {
    canCreateContent: boolean;
    canOrganizeContent?: boolean;
    canDeleteContent?: boolean;
    canEditSettings: boolean;
    canViewAnalytics: boolean;
  };
}

interface WorkspaceSidebarProps {
  workspace: WorkspaceForSidebar;
  collapsed: boolean;
  onToggle: () => void;
}

const typeBadge = (t: WorkspaceForSidebar["type"]) =>
  t === "professional"
    ? "bg-teal-50 text-teal-600 border-teal-200"
    : t === "academic"
      ? "bg-amber-50 text-amber-600 border-amber-200"
      : "bg-stone-100 text-stone-500 border-stone-200";

export const WorkspaceSidebar = ({ workspace, collapsed, onToggle }: WorkspaceSidebarProps) => {
  const base = `/w/${workspace.id}`;
  const reviewQ = useQuery({
    queryKey: ["workspace", workspace.id, "review-nav-count"],
    queryFn: async () => {
      const payload = await request<unknown>(`/workspaces/${workspace.id}/submissions/queue`);
      const { total } = parseApiListEnvelope<unknown>(payload);
      return total;
    },
    enabled: workspace.type === "academic" && workspace.role === "MANAGER",
    staleTime: 15_000,
  });
  const submissionQ = useQuery({
    queryKey: ["workspace", workspace.id, "submission-nav-count"],
    queryFn: async () => {
      const tree = await getDocumentTree(workspace.id);
      const docs = collectDocumentsFromTree(tree);
      return docs.filter((doc) => doc.status === "submitted" || doc.status === "changes_requested")
        .length;
    },
    enabled:
      workspace.type === "academic" &&
      workspace.permissions.canCreateContent &&
      workspace.role !== "VIEWER",
    staleTime: 15_000,
  });
  const allItems = getWorkspaceNavItems(workspace, {
    reviewPending: reviewQ.data ?? 0,
    submissionActive: submissionQ.data ?? 0,
  });
  const primaryNav = allItems.slice(0, 6);
  const secondaryNav = allItems.slice(6);

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col h-screen sticky top-0 shrink-0 border-r border-[var(--app-border)] bg-[var(--app-sidebar)]",
        "transition-[width] duration-200 ease-out",
        collapsed ? "w-[60px]" : "w-[260px]",
      )}
      aria-label="Workspace navigation"
    >
      {/* Header */}
      <div className={cn("border-b border-[var(--app-border-subtle)]", collapsed ? "px-2 py-3" : "px-3 py-3")}>
        <Link
          to="/dashboard"
          className={cn(
            "flex items-center gap-2 rounded-lg text-sm text-[var(--app-text-secondary)] hover:text-stone-900 hover:bg-stone-100 transition-colors",
            collapsed ? "justify-center h-8 w-8" : "px-2 py-1.5",
          )}
          aria-label="Back to dashboard"
          title={collapsed ? "Back to dashboard" : undefined}
        >
          <ArrowLeft className="h-4 w-4" />
          {!collapsed && <span>Back</span>}
        </Link>

        {!collapsed && (
          <div className="px-1 mt-3">
            <div className="flex items-center gap-2.5">
              {workspace.icon && (
                <span className="text-lg" aria-hidden="true">
                  {workspace.icon}
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[var(--app-text)] truncate">{workspace.name}</h2>
                {workspace.description && (
                  <p className="text-[11px] text-[var(--app-text-secondary)] truncate">{workspace.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <span
                className={cn(
                  "text-[9px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded border",
                  typeBadge(workspace.type),
                )}
              >
                {workspace.type}
              </span>
              <span className="font-mono text-[9px] text-[var(--app-text-tertiary)] tracking-wider uppercase">
                {workspace.roleLabel}
              </span>
            </div>
          </div>
        )}

        {collapsed && workspace.icon && (
          <div className="flex justify-center mt-2 text-lg" aria-hidden="true">
            {workspace.icon}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        <ul className={cn("space-y-1", collapsed ? "px-2" : "px-3")}>
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-lg text-sm transition-colors duration-150",
                      collapsed ? "justify-center px-2 py-2" : "px-3 py-2",
                      isActive
                        ? "text-teal-700 dark:text-[var(--app-accent)] bg-[var(--app-accent-tint)] font-semibold border-l-2 border-[var(--app-accent)]"
                        : "text-[var(--app-text-secondary)] hover:text-stone-900 hover:bg-stone-100 font-medium",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--app-bg)]",
                    )
                  }
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && typeof item.badgeCount === "number" && item.badgeCount > 0 ? (
                    <span className="ml-auto rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      {item.badgeCount}
                    </span>
                  ) : null}
                </NavLink>
              </li>
            );
          })}

          {!collapsed && (
            <li className="pt-2 mt-2 border-t border-[var(--app-border-subtle)]" aria-hidden="true" />
          )}

          {secondaryNav.map((item) => {
            const Icon = item.icon;
            if (item.locked) {
              return (
                <li key={item.to}>
                  <div
                    className={cn(
                      "flex items-center gap-3 rounded-lg text-sm text-[var(--app-text-tertiary)] cursor-not-allowed",
                      collapsed ? "justify-center px-2 py-2" : "px-3 py-2",
                    )}
                    title={collapsed ? `${item.label} (locked)` : item.lockedTitle}
                    aria-disabled="true"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && (
                      <>
                        <span>{item.label}</span>
                        <Lock className="h-3 w-3 ml-auto text-[var(--app-text-faint)]" aria-hidden="true" />
                      </>
                    )}
                  </div>
                </li>
              );
            }

            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-lg text-sm transition-colors duration-150",
                      collapsed ? "justify-center px-2 py-2" : "px-3 py-2",
                      isActive
                        ? "text-teal-700 dark:text-[var(--app-accent)] bg-[var(--app-accent-tint)] font-semibold border-l-2 border-[var(--app-accent)]"
                        : "text-[var(--app-text-secondary)] hover:text-stone-900 hover:bg-stone-100 font-medium",
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                  {!collapsed && typeof item.badgeCount === "number" && item.badgeCount > 0 ? (
                    <span className="ml-auto rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      {item.badgeCount}
                    </span>
                  ) : null}
                </NavLink>
              </li>
            );
          })}
        </ul>

        {/* Quick actions */}
        {!collapsed &&
          workspace.status === "active" &&
          workspace.permissions.canCreateContent && (
            <div className="mt-6">
              <div className="font-mono text-[10px] text-[var(--app-text-tertiary)] tracking-[0.1em] uppercase mb-2 px-6">
                Quick actions
              </div>
              <ul className="px-3 space-y-0.5">
                <li>
                  <Link
                    to={`${base}/documents/new`}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-[var(--app-text-secondary)] hover:text-teal-600 dark:hover:text-[var(--app-accent)] hover:bg-stone-100 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New document
                  </Link>
                </li>
                <li>
                  <Link
                    to={`${base}/tasks/new`}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-[var(--app-text-secondary)] hover:text-teal-600 dark:hover:text-[var(--app-accent)] hover:bg-stone-100 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New task
                  </Link>
                </li>
              </ul>
            </div>
          )}
      </nav>

      {/* Collapse toggle */}
      <div
        className={cn(
          "border-t border-[var(--app-border-subtle)] p-2",
          collapsed ? "flex justify-center" : "px-3 py-2",
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "flex items-center gap-2 rounded-lg text-[var(--app-text-tertiary)] hover:text-stone-700 hover:bg-stone-100 transition-colors duration-150 text-xs",
            collapsed ? "h-8 w-8 justify-center" : "h-8 px-2 w-full",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--app-bg)]",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
};
