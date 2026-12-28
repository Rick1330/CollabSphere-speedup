import { Plus } from "lucide-react";
import { Link } from "react-router-dom";

interface DashboardHeroProps {
  greeting: string;
  subtitle: string;
  today: string;
  roleLabel?: string;
  showCreateWorkspace: boolean;
}

export const DashboardHero = ({
  greeting,
  subtitle,
  today,
  roleLabel,
  showCreateWorkspace,
}: DashboardHeroProps) => (
  <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--app-text-secondary)] block mb-1.5">
        Overview · {today}
      </span>
      <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight">{greeting}</h1>
      <p className="text-sm text-[var(--app-text-secondary)] mt-1">
        {subtitle}
        {roleLabel && (
          <span className="ml-2 font-mono text-[10px] tracking-wider uppercase text-[var(--app-text-secondary)]">
            · {roleLabel}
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
);
