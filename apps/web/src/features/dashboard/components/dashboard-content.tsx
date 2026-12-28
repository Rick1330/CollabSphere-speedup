import { getGreeting } from "@/lib/format";
import { GetStartedChecklist } from "@/components/shared/get-started-checklist";
import { DashboardWorkspaces } from "./dashboard-workspaces";
import { DashboardTasks } from "./dashboard-tasks";
import { DashboardActivity } from "./dashboard-activity";
import { DashboardKpiBand } from "./dashboard-kpi-band";
import { DashboardHero } from "./dashboard-hero";
import { DashboardQuickActions } from "./dashboard-quick-actions";
import { buildDashboardChecklist } from "./dashboard-checklist";
import { useDashboardWorkspaces } from "./use-dashboard-workspaces";
import { RolePanel } from "./role-panels";
import { PendingInvitationsBanner } from "@/features/workspace/components/pending-invitations-banner";
import { useCurrentAccount } from "@/lib/auth-session";
import { getSessionRole } from "@/lib/session-role";

interface DashboardContentProps {
  user: { fullName: string };
}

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

  const { workspacesState, workspaces, workspacesError, loadWorkspaces } =
    useDashboardWorkspaces();
  const checklist = buildDashboardChecklist(
    workspaces,
    workspacesState,
    sessionRole,
  );
  const roleLabel = account ? sessionRole.label : undefined;

  return (
    <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1400px] mx-auto w-full">
      <DashboardHero
        greeting={greeting}
        subtitle={subtitle}
        today={today}
        roleLabel={roleLabel}
        showCreateWorkspace={showCreateWorkspace}
      />

      <DashboardQuickActions showCreateWorkspace={showCreateWorkspace} />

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
          {checklist.show && <GetStartedChecklist items={checklist.items} />}
          <DashboardTasks />
          <DashboardActivity />
        </div>
      </div>
    </main>
  );
};
