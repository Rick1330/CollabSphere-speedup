import { CheckSquare, FileText, LayoutGrid, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import type { DashboardWorkspaceSummary } from "@/api/adapters/dashboard";

type KpiState = "loading" | "loaded" | "empty" | "error";

interface DashboardKpiBandProps {
  state: KpiState;
  workspaces: DashboardWorkspaceSummary[];
}

/**
 * Summary KPI band for the dashboard. Derived entirely from the already-loaded
 * workspace summaries — no extra requests. Hidden while empty or errored so
 * the dedicated empty/error states stay the single source of truth.
 */
export const DashboardKpiBand = ({ state, workspaces }: DashboardKpiBandProps) => {
  if (state === "loading") return <LoadingBand />;
  // Archived workspaces are excluded from the "active" summary. If none are
  // active, hide the band just like the empty state.
  const activeWorkspaces = workspaces.filter((w) => w.status !== "archived");
  if (state !== "loaded" || activeWorkspaces.length === 0) return null;

  const workspaceCount = activeWorkspaces.length;
  const documentCount = activeWorkspaces.reduce((sum, w) => sum + w.docs, 0);
  const taskCount = activeWorkspaces.reduce((sum, w) => sum + w.tasks, 0);
  // Sums per-workspace memberships, not unique people across workspaces.
  const membershipCount = activeWorkspaces.reduce((sum, w) => sum + w.memberCount, 0);

  return (
    <section
      aria-label="Workspace overview"
      className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3"
    >
      <StatCard
        label="Workspaces"
        value={workspaceCount}
        helper={workspaceCount === 1 ? "active workspace" : "active workspaces"}
        icon={LayoutGrid}
        tone="teal"
      />
      <StatCard
        label="Documents"
        value={documentCount}
        helper="across your workspaces"
        icon={FileText}
        tone="neutral"
      />
      <StatCard
        label="Tasks"
        value={taskCount}
        helper="tracked across workspaces"
        icon={CheckSquare}
        tone="amber"
      />
      <StatCard
        label="Members"
        value={membershipCount}
        helper="total memberships"
        icon={Users}
        tone="emerald"
      />
    </section>
  );
};

const LoadingBand = () => (
  <section
    aria-label="Workspace overview"
    aria-busy="true"
    className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3"
  >
    {["kpi-1", "kpi-2", "kpi-3", "kpi-4"].map((id) => (
      <div
        key={id}
        className="rounded-xl border border-border bg-card p-4 motion-safe:animate-pulse"
      >
        <div className="h-3 w-16 rounded bg-muted" />
        <div className="mt-2 h-7 w-12 rounded bg-muted" />
        <div className="mt-2 h-3 w-24 rounded bg-muted" />
      </div>
    ))}
  </section>
);

export default DashboardKpiBand;
