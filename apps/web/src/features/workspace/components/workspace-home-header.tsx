import { Link } from "react-router-dom";
import {
  Archive,
  Users,
  Settings,
  FilePlus,
  ListPlus,
  UserPlus,
  FileText,
  CheckSquare,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkspaceForSidebar } from "./workspace-sidebar";
import {
  MetaDivider,
  MetaStat,
  PageHeader,
} from "@/components/shared/page-header";

const typeBadge = (t: WorkspaceForSidebar["type"]) => {
  if (t === "professional") {
    return "bg-teal-50 text-teal-600 border-teal-200";
  }
  if (t === "academic") {
    return "bg-amber-50 text-amber-600 border-amber-200";
  }
  return "bg-stone-100 text-stone-500 border-stone-200";
};

export const ArchivedBanner = ({
  workspace,
  onUnarchive,
}: {
  workspace: WorkspaceForSidebar;
  onUnarchive: () => void;
}) => (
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
        onClick={onUnarchive}
        className="h-8 px-3 rounded-lg border border-amber-300 bg-white text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors flex-shrink-0"
      >
        Unarchive
      </button>
    )}
  </div>
);

interface WorkspaceHeaderProps {
  workspace: WorkspaceForSidebar & { memberCount: number };
  templateName?: string | null;
  base: string;
  canCreate: boolean;
  docMetaCount: number;
  myTaskCount: number;
}

export const WorkspaceHeader = ({
  workspace,
  templateName,
  base,
  canCreate,
  docMetaCount,
  myTaskCount,
}: WorkspaceHeaderProps) => (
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
        <MetaStat icon={CheckSquare} value={myTaskCount} label="my tasks" singular="my task" />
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
);
