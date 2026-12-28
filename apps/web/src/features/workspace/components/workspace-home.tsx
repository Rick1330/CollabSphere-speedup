import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { Loader2 } from "lucide-react";
import {
  Archive,
  Users,
  Settings,
  FilePlus,
  ListPlus,
  UserPlus,
  FileText,
  Lock,
  AlertCircle,
  Activity as ActivityIcon,
  CheckSquare,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  relativeTime,
  fullDateTime,
  formatDueDate,
  getInitials,
  getAvatarColor,
} from "@/lib/format";
import type { WorkspaceForSidebar } from "./workspace-sidebar";
import { toast } from "sonner";
import {
  CountChip,
  MetaDivider,
  MetaStat,
  PageHeader,
} from "@/components/shared/page-header";
import { SectionHeader } from "@/components/shared/section-header";
import {
  GetStartedChecklist,
  type GetStartedItem,
} from "@/components/shared/get-started-checklist";
import { WorkspaceAcademicProgress } from "./workspace-academic-progress";
import { WorkspaceOverviewAnalytics } from "./workspace-overview-analytics";
import { SectionError } from "@/components/shared/section-error";
import { getDocumentTree, collectDocumentsFromTree } from "@/api/adapters/documents";
import { listTasksMap } from "@/api/adapters/tasks";
import { fetchWorkspaceActivityPaginated } from "@/api/adapters/activity";
import { useCurrentAccount } from "@/lib/auth-session";

interface WorkspaceHomeProps {
  workspace: WorkspaceForSidebar & { memberCount: number; documentCount?: number };
  /**
   * Name of the workspace template this workspace was created from. When
   * present, a small badge is rendered in the page header so people can see
   * the workspace is wired to a template's structure.
   */
  templateName?: string | null;
}

interface DocItem {
  id: string;
  title: string;
  folderPath?: string;
  updatedAt: string;
  isLocked?: boolean;
  lockedBy?: { fullName: string };
  status: "draft" | "submitted" | "changes_requested" | "approved" | "archived";
}

interface TaskItem {
  id: string;
  title: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: "todo" | "in_progress" | "in_review";
  dueDate?: string;
}

interface EventItem {
  id: string;
  actor: { id: string; fullName: string };
  action: string;
  resource?: { title: string };
  createdAt: string;
}

const TASK_PRIOS: TaskItem["priority"][] = ["urgent", "high", "medium", "low"];

function toTaskPriority(p: string): TaskItem["priority"] {
  return TASK_PRIOS.includes(p as TaskItem["priority"]) ? (p as TaskItem["priority"]) : "medium";
}

const typeBadge = (t: WorkspaceForSidebar["type"]) => {
  if (t === "professional") {
    return "bg-teal-50 text-teal-600 border-teal-200";
  }
  if (t === "academic") {
    return "bg-amber-50 text-amber-600 border-amber-200";
  }
  return "bg-stone-100 text-stone-500 border-stone-200";
};

const isRecentlyEdited = (updatedAt: string) =>
  Date.now() - new Date(updatedAt).getTime() < 60 * 60 * 1000;

export const WorkspaceHome = ({ workspace: initialWorkspace, templateName }: WorkspaceHomeProps) => {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const account = useCurrentAccount();
  const myId = account?.id;

  useEffect(() => {
    setWorkspace(initialWorkspace);
  }, [initialWorkspace]);

  const base = `/w/${workspace.id}`;
  const canCreate = workspace.permissions.canCreateContent && workspace.status === "active";

  const homeQueries = useQueries({
    queries: [
      {
        queryKey: queryKeys.workspaceHome.tree(workspace.id),
        queryFn: () => getDocumentTree(workspace.id),
        enabled: Boolean(workspace.id),
        staleTime: 15_000,
      },
      {
        queryKey: queryKeys.workspaceHome.tasks(workspace.id),
        queryFn: () => listTasksMap(workspace.id),
        enabled: Boolean(workspace.id),
        staleTime: 15_000,
      },
      {
        queryKey: queryKeys.workspaceHome.activity(workspace.id),
        queryFn: () => fetchWorkspaceActivityPaginated(workspace.id, { page: 1, pageSize: 8 }),
        enabled: Boolean(workspace.id),
        staleTime: 15_000,
      },
    ],
  });

  const [treeQuery, tasksQuery, activityQuery] = homeQueries;
  const tree = treeQuery.data ?? [];

  const docTotalInTree = useMemo(() => {
    let c = 0;
    const walk = (nodes: typeof tree) => {
      for (const n of nodes) {
        if (n.type === "document") c++;
        else walk(n.children);
      }
    };
    walk(tree);
    return c;
  }, [tree]);

  const docMetaCount = workspace.documentCount ?? docTotalInTree;

  const recentDocRows = useMemo(() => collectDocumentsFromTree(tree, 12), [tree]);

  const docs: DocItem[] = useMemo(
    () =>
      recentDocRows.map((row) => ({
        id: row.id,
        title: row.title,
        folderPath: row.folderPath,
        updatedAt: row.updatedAt,
        status: row.status,
        isLocked: row.isLocked,
        lockedBy: row.lockedBy,
      })),
    [recentDocRows],
  );

  const taskMap = tasksQuery.data ?? {};
  const sortedTasks = useMemo(() => {
    const open: TaskItem["status"][] = ["todo", "in_progress", "in_review"];
    const items: TaskItem[] = Object.values(taskMap)
      .filter((t) => myId && t.assignee?.id === myId)
      .filter((t) => open.includes(t.status as TaskItem["status"]))
      .map((t) => ({
        id: t.id,
        title: t.title,
        priority: toTaskPriority(t.priority),
        status: t.status as TaskItem["status"],
        dueDate: t.dueDate ? String(t.dueDate) : undefined,
      }));
    return items.sort((a, b) => {
      const aOver = a.dueDate ? formatDueDate(a.dueDate).isOverdue : false;
      const bOver = b.dueDate ? formatDueDate(b.dueDate).isOverdue : false;
      if (aOver !== bOver) return aOver ? -1 : 1;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  }, [taskMap, myId]);

  const events: EventItem[] = useMemo(() => {
    const items = activityQuery.data?.data.items ?? [];
    return items.map((e) => ({
      id: e.id,
      actor: { id: e.actor.id, fullName: e.actor.fullName },
      action: e.summary,
      resource: e.resource ? { title: e.resource.title } : undefined,
      createdAt: e.createdAt,
    }));
  }, [activityQuery.data]);

  const hasDocuments = docTotalInTree > 0 || docMetaCount > 0;
  const hasTasks = Object.keys(taskMap).length > 0;
  const hasTeammates = workspace.memberCount > 1;
  const canEditSettings = workspace.permissions.canEditSettings;
  const checklistItems: GetStartedItem[] = [
    { id: "workspace", label: "Create your workspace", done: true },
    ...(hasDocuments || canCreate
      ? [
          {
            id: "document",
            label: "Write your first document",
            done: hasDocuments,
            href: `${base}/documents/new`,
            ctaLabel: "New document",
          },
        ]
      : []),
    ...(hasTasks || canCreate
      ? [
          {
            id: "task",
            label: "Create your first task",
            done: hasTasks,
            href: `${base}/tasks/new`,
            ctaLabel: "New task",
          },
        ]
      : []),
    ...(hasTeammates || canEditSettings
      ? [
          {
            id: "invite",
            label: "Invite a teammate",
            done: hasTeammates,
            href: `${base}/members`,
            ctaLabel: "Invite",
          },
        ]
      : []),
  ];
  const homeQueriesErrored = treeQuery.isError || tasksQuery.isError;
  // React Query sets isPending to false on error, so settled also requires
  // both queries to have succeeded — otherwise failed loads would look empty.
  const homeQueriesSettled =
    !treeQuery.isPending && !tasksQuery.isPending && !homeQueriesErrored;
  const showChecklist =
    workspace.status !== "archived" &&
    homeQueriesSettled &&
    workspace.memberCount > 0 &&
    checklistItems.some((item) => !item.done);

  const handleUnarchive = () => {
    setWorkspace((w) => ({ ...w, status: "active" }));
    toast.success(`"${workspace.name}" unarchived`);
  };

  return (
    <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1400px] mx-auto w-full">
      {/* Archived banner */}
      {workspace.status === "archived" && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6"
        >
          <div className="flex items-start gap-3">
            <div
              className="h-9 w-9 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0"
              aria-hidden="true"
            >
              <Archive className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">This workspace is archived</p>
              <p className="text-xs text-stone-500 mt-0.5">
                All content is read-only. No new documents, tasks, or members can be added.
              </p>
            </div>
          </div>
          {workspace.permissions.canEditSettings && (
            <button
              type="button"
              onClick={handleUnarchive}
              className="h-8 px-3 rounded-lg border border-amber-300 bg-white text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors flex-shrink-0"
            >
              Unarchive
            </button>
          )}
        </div>
      )}

      <PageHeader
        variant="contextual"
        eyebrow="Workspace"
        title={workspace.name}
        description={workspace.description || undefined}
        icon={workspace.icon ?? "📁"}
        badges={
          <>
            <span
              className={cn(
                "text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full border",
                typeBadge(workspace.type),
              )}
            >
              {workspace.type}
            </span>
            <span className="font-mono text-[10px] text-stone-500 tracking-wider uppercase px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200">
              {workspace.roleLabel}
            </span>
            {templateName && (
              <span
                className="font-mono text-[10px] text-teal-700 tracking-wider uppercase px-2 py-0.5 rounded-full bg-teal-50 border border-teal-200 inline-flex items-center gap-1"
                title={`Created from the ${templateName} template`}
              >
                <Sparkles className="h-2.5 w-2.5" />
                {templateName}
              </span>
            )}
          </>
        }
        actions={
          canCreate ? (
            <>
              <Link to={`${base}/documents/new`}>
                <button
                  type="button"
                  className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 hover:border-stone-300 transition-all duration-150 flex items-center gap-1.5 shadow-sm"
                >
                  <FilePlus className="h-4 w-4 text-stone-500" />
                  New doc
                </button>
              </Link>
              <Link to={`${base}/tasks/new`}>
                <button
                  type="button"
                  className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 hover:border-stone-300 transition-all duration-150 flex items-center gap-1.5 shadow-sm"
                >
                  <ListPlus className="h-4 w-4 text-stone-500" />
                  New task
                </button>
              </Link>
              {workspace.permissions.canEditSettings && (
                <Link to={`${base}/members`}>
                  <button
                    type="button"
                    className="h-9 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-sm font-medium text-white transition-colors duration-150 flex items-center gap-1.5 shadow-sm"
                  >
                    <UserPlus className="h-4 w-4" />
                    Invite
                  </button>
                </Link>
              )}
            </>
          ) : undefined
        }
        meta={
          <>
            <MetaStat icon={Users} value={workspace.memberCount} label="members" singular="member" />
            <MetaDivider />
            <MetaStat icon={FileText} value={docMetaCount} label="docs" singular="doc" />
            <MetaDivider />
            <MetaStat icon={CheckSquare} value={sortedTasks.length} label="my tasks" singular="my task" />
            {workspace.permissions.canEditSettings && (
              <>
                <MetaDivider />
                <Link
                  to={`${base}/settings`}
                  className="inline-flex items-center gap-1.5 text-stone-400 hover:text-[var(--app-accent)] transition-colors"
                >
                  <Settings className="h-3 w-3" aria-hidden="true" />
                  Settings
                </Link>
              </>
            )}
          </>
        }
      />

      {/* Academic supervisor progress — only shown for academic workspaces */}
      {workspace.type === "academic" && workspace.status === "active" && (
        <WorkspaceAcademicProgress
          workspaceId={workspace.id}
          isSupervisorView={
            // OWNER and roles that can edit settings act as supervisors here
            workspace.permissions.canEditSettings
          }
        />
      )}

      {/* Client-side analytics derived from the already-fetched tree + tasks.
          Only rendered once both queries settled successfully — failed queries
          surface their own error + retry in the affected panels below. */}
      {homeQueriesSettled && (
        <WorkspaceOverviewAnalytics
          workspaceId={workspace.id}
          workspaceType={workspace.type}
          tasks={taskMap}
          tree={tree}
          canViewAnalytics={workspace.permissions.canViewAnalytics}
        />
      )}

      {/* Asymmetric grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 mt-8">
        {/* LEFT — Documents */}
        <section aria-labelledby="recent-docs-heading">
          <SectionHeader
            id="recent-docs-heading"
            variant="primary"
            title="Recent documents"
            count={<CountChip value={docMetaCount} />}
            action={
              <Link
                to={`${base}/documents`}
                className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors"
              >
                View all →
              </Link>
            }
          />

          <div className="rounded-xl border border-stone-200 bg-white p-3">
            {treeQuery.isPending ? (
              <div
                className="flex items-center justify-center gap-2 py-14 text-sm text-stone-500"
                aria-busy="true"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading documents…
              </div>
            ) : treeQuery.isError ? (
              <SectionError
                sectionName="documents"
                error={treeQuery.error}
                onRetry={() => void treeQuery.refetch()}
              />
            ) : docs.length === 0 ? (
              <EmptyDocs
                base={base}
                canCreate={canCreate}
                viewerOnly={!workspace.permissions.canCreateContent}
              />
            ) : (
              <ul className="divide-y divide-stone-100">
                {docs.map((doc) => (
                  <li key={doc.id}>
                    <Link
                      to={`${base}/documents/${doc.id}`}
                      className="group flex items-center gap-3 py-3 px-3 -mx-3 rounded-lg hover:bg-stone-50 transition-colors duration-150"
                    >
                      <div className="h-9 w-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center flex-shrink-0 group-hover:bg-[var(--app-accent-tint)] group-hover:border-[var(--app-accent)] transition-colors duration-200">
                        <FileText
                          className="h-4 w-4 text-stone-400 group-hover:text-[var(--app-accent)] transition-colors duration-200"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate group-hover:text-[var(--app-accent)] transition-colors duration-200">
                          {doc.title}
                        </p>
                        <p className="text-xs text-stone-400 truncate mt-0.5">
                          {doc.folderPath || "Root"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isRecentlyEdited(doc.updatedAt) && (
                          <div
                            className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0"
                            title="Recently edited"
                            aria-label="Recently edited"
                          />
                        )}
                        {doc.isLocked && (
                          <Lock
                            className="h-3.5 w-3.5 text-[var(--app-warning)] flex-shrink-0"
                            aria-label={`Locked by ${doc.lockedBy?.fullName ?? "unknown"}`}
                          />
                        )}
                        {doc.status !== "draft" && (
                          <span
                            className={cn(
                              "text-[9px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded border",
                              doc.status === "submitted" &&
                                "bg-amber-50 text-amber-600 border-amber-200",
                              doc.status === "changes_requested" &&
                                "bg-red-50 text-red-600 border-red-200",
                              doc.status === "approved" &&
                                "bg-emerald-50 text-emerald-600 border-emerald-200",
                              doc.status === "archived" &&
                                "bg-stone-100 text-stone-500 border-stone-200",
                            )}
                          >
                            {doc.status === "changes_requested"
                              ? "CHANGES"
                              : doc.status.toUpperCase()}
                          </span>
                        )}
                        <time
                          dateTime={doc.updatedAt}
                          title={fullDateTime(doc.updatedAt)}
                          className="font-mono text-[10px] text-stone-400 tracking-wider hidden sm:inline"
                        >
                          {relativeTime(doc.updatedAt)}
                        </time>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* RIGHT — Tasks + Activity */}
        <div className="flex flex-col gap-6">
          {showChecklist && <GetStartedChecklist items={checklistItems} />}

          {/* My tasks */}
          <section
            aria-labelledby="my-tasks-heading"
            className="rounded-xl border border-stone-200 bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between mb-3">
              <h2
                id="my-tasks-heading"
                className="text-sm font-semibold text-stone-900 flex items-center gap-2"
              >
                My tasks
                <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-teal-50 border border-teal-200 text-[10px] font-mono font-semibold text-teal-700 flex items-center justify-center">
                  {sortedTasks.length}
                </span>
              </h2>
              <Link
                to={`${base}/tasks`}
                className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors"
              >
                View all →
              </Link>
            </div>

            {tasksQuery.isPending ? (
              <div className="flex items-center gap-2 py-8 text-xs text-stone-500" aria-busy="true">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading tasks…
              </div>
            ) : tasksQuery.isError ? (
              <SectionError
                sectionName="tasks"
                error={tasksQuery.error}
                onRetry={() => void tasksQuery.refetch()}
              />
            ) : sortedTasks.length === 0 ? (
              <EmptySmall icon={CheckSquare} title="No tasks assigned" subtitle="You're all clear." />
            ) : (
              <ul>
                {sortedTasks.map((task) => {
                  const due = task.dueDate ? formatDueDate(task.dueDate) : null;
                  return (
                    <li key={task.id}>
                      <Link
                        to={`${base}/tasks/${task.id}`}
                        className="group flex items-start gap-3 py-3 px-3 -mx-3 rounded-lg hover:bg-stone-50 transition-colors duration-150"
                      >
                        <div
                          className={cn(
                            "w-1 self-stretch min-h-[40px] rounded-full flex-shrink-0",
                            task.priority === "urgent" && "bg-[var(--app-error)]",
                            task.priority === "high" && "bg-[var(--app-warning)]",
                            task.priority === "medium" && "bg-[var(--app-accent)]",
                            task.priority === "low" && "bg-[var(--app-border-strong)]",
                          )}
                          aria-hidden="true"
                        />
                        <span className="sr-only">Priority: {task.priority}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-stone-900 truncate group-hover:text-[var(--app-accent)] transition-colors duration-150">
                            {task.title}
                          </p>
                          {due && (
                            <span
                              className={cn(
                                "text-[11px] font-medium flex items-center gap-1 mt-1",
                                due.isOverdue && "text-red-600",
                                due.isDueToday && "text-amber-600",
                                !due.isOverdue && !due.isDueToday && "text-stone-500",
                              )}
                            >
                              {due.isOverdue && (
                                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              )}
                              {due.text}
                            </span>
                          )}
                        </div>
                        <span
                          className={cn(
                            "text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5",
                            task.status === "todo" && "bg-stone-100 text-stone-500",
                            task.status === "in_progress" &&
                              "bg-teal-50 text-teal-600 border border-teal-200",
                            task.status === "in_review" &&
                              "bg-amber-50 text-amber-600 border border-amber-200",
                          )}
                        >
                          {task.status === "todo" && "TODO"}
                          {task.status === "in_progress" && "PROGRESS"}
                          {task.status === "in_review" && "REVIEW"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Activity */}
          <section
            aria-labelledby="activity-heading"
            className="rounded-xl border border-stone-200 bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 id="activity-heading" className="text-sm font-semibold text-stone-900">
                Recent activity
              </h2>
              <Link
                to={`${base}/activity`}
                className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors ml-auto"
              >
                View all →
              </Link>
            </div>

            {activityQuery.isPending ? (
              <div className="flex items-center gap-2 py-8 text-xs text-stone-500" aria-busy="true">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading activity…
              </div>
            ) : activityQuery.isError ? (
              <SectionError
                sectionName="activity"
                error={activityQuery.error}
                onRetry={() => void activityQuery.refetch()}
              />
            ) : events.length === 0 ? (
              <EmptySmall
                icon={ActivityIcon}
                title="No activity recorded yet"
                subtitle="Activity will appear here as your team works."
              />
            ) : (
              <ol>
                {events.map((event, idx) => {
                  const showConnector = idx < events.length - 1;
                  return (
                    <li key={event.id} className="relative">
                      {showConnector && (
                        <div
                          className="absolute left-[15px] top-8 bottom-0 w-px bg-stone-100"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex gap-3 pb-5">
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 border-2 border-[var(--app-surface)] shadow-sm"
                          style={{
                            backgroundColor: getAvatarColor(event.actor.id),
                            color: "white",
                          }}
                          aria-hidden="true"
                        >
                          {getInitials(event.actor.fullName, 1)}
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <p className="text-[13px] text-stone-600 leading-relaxed">
                            <span className="font-medium text-stone-900">
                              {event.actor.fullName}
                            </span>{" "}
                            {event.action}
                          </p>
                          {event.resource && (
                            <p className="text-[13px] text-stone-500 mt-0.5">
                              <span className="font-medium text-stone-700">
                                "{event.resource.title}"
                              </span>
                            </p>
                          )}
                          <time
                            dateTime={event.createdAt}
                            title={fullDateTime(event.createdAt)}
                            className="font-mono text-[10px] text-stone-400 tracking-wider mt-1 block"
                          >
                            {relativeTime(event.createdAt)}
                          </time>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

const EmptyDocs = ({
  base,
  canCreate,
  viewerOnly,
}: {
  base: string;
  canCreate: boolean;
  viewerOnly: boolean;
}) => (
  <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50/50 py-10 text-center">
    <div className="h-10 w-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center mx-auto">
      <FileText className="h-5 w-5 text-stone-400" aria-hidden="true" />
    </div>
    <h3 className="text-sm font-semibold text-stone-900 mt-4">No documents yet</h3>
    <p className="text-sm text-stone-500 mt-1.5 max-w-xs mx-auto">
      {viewerOnly
        ? "No documents have been created in this workspace yet."
        : "Create your first document to start collaborating."}
    </p>
    {canCreate && (
      <Link to={`${base}/documents/new`}>
        <button
          type="button"
          className="mt-4 h-8 px-4 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition-colors flex items-center gap-1.5 mx-auto shadow-sm"
        >
          <FilePlus className="h-3.5 w-3.5" />
          New document
        </button>
      </Link>
    )}
  </div>
);

const EmptySmall = ({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: typeof CheckSquare;
  title: string;
  subtitle: string;
}) => (
  <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50/50 py-8 text-center">
    <div className="h-9 w-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center mx-auto">
      <Icon className="h-4 w-4 text-stone-400" aria-hidden="true" />
    </div>
    <h3 className="text-sm font-semibold text-stone-900 mt-3">{title}</h3>
    <p className="text-xs text-stone-500 mt-1 max-w-[200px] mx-auto">{subtitle}</p>
  </div>
);
