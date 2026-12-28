import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { MOCK_ACADEMIC_PROGRESS } from "@/lib/mock-academic";
import { getDocumentTree, type TreeNode } from "@/api/adapters/documents";
import type { TreeDocumentNode } from "@/features/documents/components/document-tree";
import { queryKeys } from "@/lib/query-keys";
import {
  AcademicHeader,
  AcademicProgressError,
  AcademicProgressLoading,
  AwaitingReviewCard,
  CountStrip,
  RecentlyReviewedCard,
  StudentsOpenCyclesCard,
  type AcademicCounts,
  type AcademicQueueRowItem,
  type AcademicSnapshotData,
} from "./workspace-academic-progress-parts";

interface WorkspaceAcademicProgressProps {
  workspaceId: string;
  /** True when the viewer is supervisor/owner/manager. */
  isSupervisorView: boolean;
}

interface DocRow {
  id: string;
  title: string;
  folderPath: string;
  updatedAt: string;
  status: TreeDocumentNode["status"];
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isApiWorkspaceId(id: string) {
  return UUID_RE.test(id.trim());
}

function flattenDocuments(nodes: TreeNode[]): TreeDocumentNode[] {
  const out: TreeDocumentNode[] = [];
  const walk = (ns: TreeNode[]) => {
    for (const n of ns) {
      if (n.type === "document") out.push(n);
      else walk(n.children);
    }
  };
  walk(nodes);
  return out;
}

function emptyLiveSnapshot(): AcademicSnapshotData {
  return {
    counts: { draft: 0, submitted: 0, changes_requested: 0, approved: 0 },
    awaitingReview: [],
    recentlyReviewed: [],
    studentsWithOpenCycles: [],
  };
}

function countStatuses(docs: DocRow[]): AcademicCounts {
  const counts: AcademicCounts = {
    draft: 0,
    submitted: 0,
    changes_requested: 0,
    approved: 0,
  };
  for (const d of docs) {
    const key = d.status as keyof AcademicCounts;
    if (key in counts) counts[key] += 1;
  }
  return counts;
}

function toQueueItem(row: DocRow): AcademicQueueRowItem {
  return {
    documentId: row.id,
    documentTitle: row.title,
    folderPath: row.folderPath,
    studentId: row.id,
    studentName: "Workspace collaborator",
    status: row.status as AcademicQueueRowItem["status"],
    lastEventAt: row.updatedAt,
  };
}

function isAwaitingReview(d: DocRow): boolean {
  return d.status === "submitted" || d.status === "changes_requested";
}

function byRecencyDesc(a: DocRow, b: DocRow): number {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

function buildAcademicSnapshotFromDocs(docs: DocRow[]): AcademicSnapshotData {
  const awaitingReview = docs
    .filter(isAwaitingReview)
    .sort(byRecencyDesc)
    .slice(0, 12)
    .map(toQueueItem);

  const recentlyReviewed = docs
    .filter((d) => d.status === "approved")
    .sort(byRecencyDesc)
    .slice(0, 8)
    .map(toQueueItem);

  return {
    counts: countStatuses(docs),
    awaitingReview,
    recentlyReviewed,
    studentsWithOpenCycles: [],
  };
}

function findFolderPath(
  nodes: TreeNode[],
  documentId: string,
  trail: string[] = [],
): string | null {
  for (const n of nodes) {
    if (n.type === "folder") {
      const hit = findFolderPath(n.children, documentId, [...trail, n.name]);
      if (hit !== null) return hit;
    } else if (n.id === documentId) {
      return trail.length ? trail.join(" / ") : null;
    }
  }
  return null;
}

function buildLiveSnapshot(
  tree: TreeNode[] | undefined,
  useLive: boolean,
): AcademicSnapshotData | null {
  if (!useLive || !tree) return null;
  const rows = flattenDocuments(tree).map((d) => ({
    id: d.id,
    title: d.title,
    folderPath: findFolderPath(tree, d.id) ?? "Root",
    updatedAt: d.updatedAt,
    status: d.status,
  }));
  return buildAcademicSnapshotFromDocs(rows);
}

/**
 * Supervisor progress block for academic workspaces.
 * Shows: status counts strip + "Awaiting your review" queue + recently reviewed.
 *
 * For real API workspace UUIDs, data is derived from the live document tree.
 * Legacy non-UUID routes may still use the seeded mock snapshot.
 */
export const WorkspaceAcademicProgress = ({
  workspaceId,
  isSupervisorView,
}: WorkspaceAcademicProgressProps) => {
  const useLive = isApiWorkspaceId(workspaceId);

  const treeQuery = useQuery({
    queryKey: queryKeys.workspaceHome.tree(workspaceId),
    queryFn: () => getDocumentTree(workspaceId),
    enabled: useLive,
    staleTime: 15_000,
  });

  const liveSnapshot = useMemo(
    () => buildLiveSnapshot(treeQuery.data, useLive),
    [treeQuery.data, useLive],
  );

  if (useLive && treeQuery.isPending) return <AcademicProgressLoading />;
  if (useLive && treeQuery.isError) {
    return <AcademicProgressError onRetry={() => void treeQuery.refetch()} />;
  }

  const data: AcademicSnapshotData = useLive
    ? (liveSnapshot ?? emptyLiveSnapshot())
    : MOCK_ACADEMIC_PROGRESS;
  const base = `/w/${workspaceId}`;

  return (
    <section aria-labelledby="academic-progress-heading" className="mt-10">
      <AcademicHeader base={base} isSupervisorView={isSupervisorView} />

      <CountStrip counts={data.counts} isSupervisorView={isSupervisorView} />

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
        <AwaitingReviewCard
          items={data.awaitingReview}
          base={base}
          isSupervisorView={isSupervisorView}
        />
        <div className="space-y-5">
          <RecentlyReviewedCard items={data.recentlyReviewed} base={base} />
          {isSupervisorView && data.studentsWithOpenCycles.length > 0 && (
            <StudentsOpenCyclesCard students={data.studentsWithOpenCycles} />
          )}
        </div>
      </div>
    </section>
  );
};
