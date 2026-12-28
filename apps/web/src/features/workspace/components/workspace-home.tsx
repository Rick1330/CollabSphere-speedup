import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { WorkspaceForSidebar } from "./workspace-sidebar";
import { GetStartedChecklist } from "@/components/shared/get-started-checklist";
import { useCurrentAccount } from "@/lib/auth-session";
import { useWorkspaceHomeData } from "./workspace-home-data";
import { buildChecklistItems, shouldShowChecklist } from "./workspace-home-checklist";
import { ArchivedBanner, WorkspaceHeader } from "./workspace-home-header";
import { WorkspaceInsights } from "./workspace-home-insights";
import { RecentDocumentsSection } from "./workspace-home-documents";
import { ActivitySection, MyTasksSection } from "./workspace-home-side-panels";

interface WorkspaceHomeProps {
  workspace: WorkspaceForSidebar & { memberCount: number; documentCount?: number };
  /**
   * Name of the workspace template this workspace was created from. When
   * present, a small badge is rendered in the page header so people can see
   * the workspace is wired to a template's structure.
   */
  templateName?: string | null;
}

export const WorkspaceHome = ({ workspace: initialWorkspace, templateName }: WorkspaceHomeProps) => {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const account = useCurrentAccount();
  const myId = account?.id;

  useEffect(() => {
    setWorkspace(initialWorkspace);
  }, [initialWorkspace]);

  const base = `/w/${workspace.id}`;
  const canCreate = workspace.permissions.canCreateContent && workspace.status === "active";
  const {
    treeQuery,
    tasksQuery,
    activityQuery,
    tree,
    docs,
    docTotalInTree,
    taskMap,
    sortedTasks,
    events,
    homeQueriesSettled,
  } = useWorkspaceHomeData(workspace.id, myId);

  const docMetaCount = workspace.documentCount ?? docTotalInTree;
  const hasDocuments = docTotalInTree > 0 || docMetaCount > 0;
  const hasTasks = Object.keys(taskMap).length > 0;
  const hasTeammates = workspace.memberCount > 1;
  const canEditSettings = workspace.permissions.canEditSettings;

  const checklistItems = useMemo(
    () =>
      buildChecklistItems({
        base,
        canCreate,
        canEditSettings,
        hasDocuments,
        hasTasks,
        hasTeammates,
      }),
    [base, canCreate, canEditSettings, hasDocuments, hasTasks, hasTeammates],
  );

  const showChecklist = shouldShowChecklist({
    status: workspace.status,
    memberCount: workspace.memberCount,
    queriesSettled: homeQueriesSettled,
    items: checklistItems,
  });

  const handleUnarchive = () => {
    setWorkspace((w) => ({ ...w, status: "active" }));
    toast.success(`"${workspace.name}" unarchived`);
  };

  return (
    <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1400px] mx-auto w-full">
      {workspace.status === "archived" && (
        <ArchivedBanner workspace={workspace} onUnarchive={handleUnarchive} />
      )}

      <WorkspaceHeader
        workspace={workspace}
        templateName={templateName}
        base={base}
        canCreate={canCreate}
        docMetaCount={docMetaCount}
        myTaskCount={sortedTasks.length}
      />

      <WorkspaceInsights
        workspace={workspace}
        taskMap={taskMap}
        tree={tree}
        settled={homeQueriesSettled}
      />

      {/* Asymmetric grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 mt-8">
        <RecentDocumentsSection
          base={base}
          canCreate={canCreate}
          viewerOnly={!workspace.permissions.canCreateContent}
          docMetaCount={docMetaCount}
          docs={docs}
          query={treeQuery}
        />

        {/* RIGHT — Tasks + Activity */}
        <div className="flex flex-col gap-6">
          {showChecklist && <GetStartedChecklist items={checklistItems} />}
          <MyTasksSection base={base} tasks={sortedTasks} query={tasksQuery} />
          <ActivitySection base={base} events={events} query={activityQuery} />
        </div>
      </div>
    </main>
  );
};
