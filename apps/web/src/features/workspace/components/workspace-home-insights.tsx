import type { TreeNode } from "@/api/adapters/documents";
import type { WorkspaceForSidebar } from "./workspace-sidebar";
import type { TaskLike } from "./workspace-overview-metrics";
import { WorkspaceAcademicProgress } from "./workspace-academic-progress";
import { WorkspaceOverviewAnalytics } from "./workspace-overview-analytics";

interface WorkspaceInsightsProps {
  workspace: WorkspaceForSidebar;
  taskMap: Record<string, TaskLike>;
  tree: TreeNode[];
  settled: boolean;
}

/**
 * Overview sections derived from the shared tree/task queries.
 * - Academic workspaces (active) show supervisor progress.
 * - The pulse analytics render only once both queries settled successfully;
 *   failed queries surface their own error + retry in the affected panels.
 */
export const WorkspaceInsights = ({
  workspace,
  taskMap,
  tree,
  settled,
}: WorkspaceInsightsProps) => {
  const showAcademic = workspace.type === "academic" && workspace.status === "active";
  return (
    <>
      {showAcademic && (
        <WorkspaceAcademicProgress
          workspaceId={workspace.id}
          // OWNER and roles that can edit settings act as supervisors here
          isSupervisorView={workspace.permissions.canEditSettings}
        />
      )}
      {settled && (
        <WorkspaceOverviewAnalytics
          workspaceId={workspace.id}
          workspaceType={workspace.type}
          tasks={taskMap}
          tree={tree}
          canViewAnalytics={workspace.permissions.canViewAnalytics}
        />
      )}
    </>
  );
};
