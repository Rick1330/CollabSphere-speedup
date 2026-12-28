import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, LayoutGrid, Plus, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { getGreeting } from "@/lib/format";
import {
  GetStartedChecklist,
  type GetStartedItem,
} from "@/components/shared/get-started-checklist";
import { DashboardWorkspaces } from "./dashboard-workspaces";
import { DashboardTasks } from "./dashboard-tasks";
import { DashboardActivity } from "./dashboard-activity";
import { DashboardKpiBand } from "./dashboard-kpi-band";
import { RolePanel } from "./role-panels";
import { PendingInvitationsBanner } from "@/features/workspace/components/pending-invitations-banner";
import { useCurrentAccount } from "@/lib/auth-session";
import { getSessionRole } from "@/lib/session-role";
import {
  getDashboardWorkspaces,
  type DashboardWorkspaceSummary,
} from "@/api/adapters/dashboard";

interface DashboardContentProps {
  user: { fullName: string };
}

type WorkspacesState = "loading" | "loaded" | "empty" | "error";

const DAY_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

export const DashboardContent = ({ user }: DashboardContentProps) => {
  const { greeting, subtitle } = getGreeting(user.fullName);
  const today = DAY_FORMATTER.format(new Date());
  const account = useCurrentAccount();
  const sessionRole = getSessionRole(account);

  // Viewers can't create workspaces.
  const showCreateWorkspace = !sessionRole.isReadOnly;

  const [workspacesState, setWorkspacesState] = useState<WorkspacesState>("loading");
  const [workspaces, setWorkspaces] = useState<DashboardWorkspaceSummary[]>([]);
  const [workspacesError, setWorkspacesError] = useState<unknown>(undefined);

  // Ignore stale responses and state updates after unmount.
  const requestSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadWorkspaces = useCallback(() => {
    const requestId = ++requestSeqRef.current;
    setWorkspacesState("loading");
    setWorkspacesError(undefined);
    getDashboardWorkspaces()
      .then((data) => {
        if (!isMountedRef.current || requestId !== requestSeqRef.current) return;
        setWorkspaces(data);
        setWorkspacesState(data.length === 0 ? "empty" : "loaded");
      })
      .catch((err: unknown) => {
        if (!isMountedRef.current || requestId !== requestSeqRef.current) return;
        setWorkspacesError(err);
        setWorkspacesState("error");
      });
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  const primaryWorkspace = workspaces[0];
  const canCreateContent = primaryWorkspace
    ? !sessionRole.isReadOnly && primaryWorkspace.role !== "VIEWER"
    : false;
  const hasDocuments = primaryWorkspace ? primaryWorkspace.docs > 0 : false;
  const hasTasks = primaryWorkspace ? primaryWorkspace.tasks > 0 : false;
  const hasTeammates = primaryWorkspace ? primaryWorkspace.memberCount > 1 : false;
  // Same predicate MemberList uses to show invite controls.
  const canInvite =
    primaryWorkspace?.role === "OWNER" || primaryWorkspace?.role === "ADMIN";
  const checklistItems: GetStartedItem[] = primaryWorkspace
    ? [
        { id: "workspace", label: "Create your workspace", done: true },
        ...(hasDocuments || canCreateContent
          ? [
              {
                id: "document",
                label: "Write your first document",
                done: hasDocuments,
                href: `/w/${primaryWorkspace.id}/documents/new`,
                ctaLabel: "New document",
              },
            ]
          : []),
        ...(hasTasks || canCreateContent
          ? [
              {
                id: "task",
                label: "Create your first task",
                done: hasTasks,
                href: `/w/${primaryWorkspace.id}/tasks`,
                ctaLabel: "Open tasks",
              },
            ]
          : []),
        ...(hasTeammates || canInvite
          ? [
              {
                id: "invite",
                label: "Invite a teammate",
                done: hasTeammates,
                href: `/w/${primaryWorkspace.id}/members`,
                ctaLabel: "Invite",
              },
            ]
          : []),
      ]
    : [];
  // Archived workspaces don't accept new content; never surface onboarding
  // CTAs that target an archived primary workspace.
  const showChecklist =
    workspacesState === "loaded" &&
    primaryWorkspace !== undefined &&
    primaryWorkspace.status !== "archived" &&
    checklistItems.some((item) => !item.done);

  const quickActions = [
    ...(showCreateWorkspace
      ? [{ to: "/workspaces/new", label: "New workspace", icon: Plus }]
      : []),
    { to: "/workspaces", label: "Workspaces", icon: LayoutGrid },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1400px] mx-auto w-full">
      {/* Greeting */}
      <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--app-text-secondary)] block mb-1.5">
            Overview · {today}
          </span>
          <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight">{greeting}</h1>
          <p className="text-sm text-[var(--app-text-secondary)] mt-1">
            {subtitle}
            {account && (
              <span className="ml-2 font-mono text-[10px] tracking-wider uppercase text-[var(--app-text-secondary)]">
                · {sessionRole.label}
              </span>
            )}
          </p>
        </div>
        {showCreateWorkspace && (
          <div className="flex items-center gap-2 mt-3 sm:mt-0">
            <Link to="/workspaces/new">
              <button
                className="h-9 px-4 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium
                  transition-colors duration-150 flex items-center gap-2 shadow-sm
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" />
                New workspace
              </button>
            </Link>
          </div>
        )}
      </header>

      {/* Quick actions */}
      <nav aria-label="Quick actions" className="mt-5 flex flex-wrap items-center gap-2">
        {quickActions.map(({ to, label, icon: Icon }) => (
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

      {/* KPI band */}
      <DashboardKpiBand state={workspacesState} workspaces={workspaces} />

      {/* Role-specific panel */}
      <div className="mt-6">
        <RolePanel sessionRole={sessionRole} />
      </div>

      <div className="mt-6">
        <PendingInvitationsBanner />
      </div>

      {/* Asymmetric grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 mt-6 items-start">
        <div>
          <DashboardWorkspaces
            state={workspacesState}
            workspaces={workspaces}
            loadError={workspacesError}
            onRetry={loadWorkspaces}
          />
        </div>
        <div className="flex flex-col gap-6">
          {showChecklist && <GetStartedChecklist items={checklistItems} />}
          <DashboardTasks />
          <DashboardActivity />
        </div>
      </div>
    </main>
  );
};
