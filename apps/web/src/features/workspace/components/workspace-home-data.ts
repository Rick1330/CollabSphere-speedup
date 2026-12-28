import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { formatDueDate } from "@/lib/format";
import {
  getDocumentTree,
  collectDocumentsFromTree,
  type TreeNode,
} from "@/api/adapters/documents";
import { listTasksMap, type TaskDetail } from "@/api/adapters/tasks";
import { fetchWorkspaceActivityPaginated } from "@/api/adapters/activity";

export interface DocItem {
  id: string;
  title: string;
  folderPath?: string;
  updatedAt: string;
  isLocked?: boolean;
  lockedBy?: { fullName: string };
  status: "draft" | "submitted" | "changes_requested" | "approved" | "archived";
}

export interface TaskItem {
  id: string;
  title: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: "todo" | "in_progress" | "in_review";
  dueDate?: string;
}

export interface EventItem {
  id: string;
  actor: { id: string; fullName: string };
  action: string;
  resource?: { title: string };
  createdAt: string;
}

const OPEN_TASK_STATUSES: TaskItem["status"][] = ["todo", "in_progress", "in_review"];
const TASK_PRIOS: TaskItem["priority"][] = ["urgent", "high", "medium", "low"];

function toTaskPriority(p: string): TaskItem["priority"] {
  return TASK_PRIOS.includes(p as TaskItem["priority"])
    ? (p as TaskItem["priority"])
    : "medium";
}

function countDocumentsTree(nodes: TreeNode[]): number {
  let count = 0;
  for (const node of nodes) {
    if (node.type === "document") count += 1;
    else count += countDocumentsTree(node.children);
  }
  return count;
}

function isOpenTask(task: TaskDetail): boolean {
  return OPEN_TASK_STATUSES.includes(task.status as TaskItem["status"]);
}

function toTaskItem(task: TaskDetail): TaskItem {
  return {
    id: task.id,
    title: task.title,
    priority: toTaskPriority(task.priority),
    status: task.status as TaskItem["status"],
    dueDate: task.dueDate ? String(task.dueDate) : undefined,
  };
}

function isTaskOverdue(task: TaskItem): boolean {
  return task.dueDate ? formatDueDate(task.dueDate).isOverdue : false;
}

function compareTasks(a: TaskItem, b: TaskItem): number {
  const aOver = isTaskOverdue(a);
  const bOver = isTaskOverdue(b);
  if (aOver !== bOver) return aOver ? -1 : 1;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
}

function mapTasks(
  taskMap: Record<string, TaskDetail>,
  myId: string | undefined,
): TaskItem[] {
  return Object.values(taskMap)
    .filter((t) => Boolean(myId) && t.assignee?.id === myId)
    .filter(isOpenTask)
    .map(toTaskItem)
    .sort(compareTasks);
}

type ActivityPage = Awaited<ReturnType<typeof fetchWorkspaceActivityPaginated>>;

function mapEvents(page: ActivityPage | undefined): EventItem[] {
  const items = page?.data.items ?? [];
  return items.map((e) => ({
    id: e.id,
    actor: { id: e.actor.id, fullName: e.actor.fullName },
    action: e.summary,
    resource: e.resource ? { title: e.resource.title } : undefined,
    createdAt: e.createdAt,
  }));
}

/**
 * Owns the three Overview queries (tree, tasks, activity) and the pure
 * derivations over their results. Queries are keyed by `queryKeys.workspaceHome`
 * so other Overview blocks share the same cached data.
 */
export function useWorkspaceHomeData(workspaceId: string, myId: string | undefined) {
  const homeQueries = useQueries({
    queries: [
      {
        queryKey: queryKeys.workspaceHome.tree(workspaceId),
        queryFn: () => getDocumentTree(workspaceId),
        enabled: Boolean(workspaceId),
        staleTime: 15_000,
      },
      {
        queryKey: queryKeys.workspaceHome.tasks(workspaceId),
        queryFn: () => listTasksMap(workspaceId),
        enabled: Boolean(workspaceId),
        staleTime: 15_000,
      },
      {
        queryKey: queryKeys.workspaceHome.activity(workspaceId),
        queryFn: () =>
          fetchWorkspaceActivityPaginated(workspaceId, { page: 1, pageSize: 8 }),
        enabled: Boolean(workspaceId),
        staleTime: 15_000,
      },
    ],
  });

  const [treeQuery, tasksQuery, activityQuery] = homeQueries;
  const tree = useMemo(() => treeQuery.data ?? [], [treeQuery.data]);
  const taskMap = useMemo(() => tasksQuery.data ?? {}, [tasksQuery.data]);

  const docTotalInTree = useMemo(() => countDocumentsTree(tree), [tree]);

  const docs: DocItem[] = useMemo(
    () =>
      collectDocumentsFromTree(tree, 12).map((row) => ({
        id: row.id,
        title: row.title,
        folderPath: row.folderPath,
        updatedAt: row.updatedAt,
        status: row.status,
        isLocked: row.isLocked,
        lockedBy: row.lockedBy,
      })),
    [tree],
  );

  const sortedTasks = useMemo(() => mapTasks(taskMap, myId), [taskMap, myId]);

  const events = useMemo(() => mapEvents(activityQuery.data), [activityQuery.data]);

  const homeQueriesErrored = treeQuery.isError || tasksQuery.isError;
  // React Query sets isPending to false on error, so settled also requires
  // both queries to have succeeded — otherwise failed loads would look empty.
  const homeQueriesSettled =
    !treeQuery.isPending && !tasksQuery.isPending && !homeQueriesErrored;

  return {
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
  };
}
