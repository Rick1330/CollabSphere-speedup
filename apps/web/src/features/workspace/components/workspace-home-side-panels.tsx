import { Link } from "react-router-dom";
import {
  AlertCircle,
  Activity as ActivityIcon,
  CheckSquare,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  relativeTime,
  fullDateTime,
  formatDueDate,
  getInitials,
  getAvatarColor,
} from "@/lib/format";
import { SectionError } from "@/components/shared/section-error";
import type { EventItem, TaskItem } from "./workspace-home-data";

interface PanelQuery {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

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

const PRIORITY_BAR_CLASS: Record<TaskItem["priority"], string> = {
  urgent: "bg-[var(--app-error)]",
  high: "bg-[var(--app-warning)]",
  medium: "bg-[var(--app-accent)]",
  low: "bg-[var(--app-border-strong)]",
};

const TASK_STATUS_BADGE: Record<TaskItem["status"], string> = {
  todo: "bg-stone-100 text-stone-500",
  in_progress: "bg-teal-50 text-teal-600 border border-teal-200",
  in_review: "bg-amber-50 text-amber-600 border border-amber-200",
};

const TASK_STATUS_LABEL: Record<TaskItem["status"], string> = {
  todo: "TODO",
  in_progress: "PROGRESS",
  in_review: "REVIEW",
};

const TaskRow = ({ task, base }: { task: TaskItem; base: string }) => {
  const due = task.dueDate ? formatDueDate(task.dueDate) : null;
  return (
    <li>
      <Link
        to={`${base}/tasks/${task.id}`}
        className="group flex items-start gap-3 py-3 px-3 -mx-3 rounded-lg hover:bg-stone-50 transition-colors duration-150"
      >
        <div
          className={cn(
            "w-1 self-stretch min-h-[40px] rounded-full flex-shrink-0",
            PRIORITY_BAR_CLASS[task.priority],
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
              {due.isOverdue && <AlertCircle className="h-3 w-3" aria-hidden="true" />}
              {due.text}
            </span>
          )}
        </div>
        <span
          className={cn(
            "text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5",
            TASK_STATUS_BADGE[task.status],
          )}
        >
          {TASK_STATUS_LABEL[task.status]}
        </span>
      </Link>
    </li>
  );
};

const TasksBody = ({
  base,
  tasks,
  query,
}: {
  base: string;
  tasks: TaskItem[];
  query: PanelQuery;
}) => {
  if (query.isPending) {
    return (
      <div className="flex items-center gap-2 py-8 text-xs text-stone-500" aria-busy="true">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading tasks…
      </div>
    );
  }
  if (query.isError) {
    return (
      <SectionError
        sectionName="tasks"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (tasks.length === 0) {
    return (
      <EmptySmall icon={CheckSquare} title="No tasks assigned" subtitle="You're all clear." />
    );
  }
  return (
    <ul>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} base={base} />
      ))}
    </ul>
  );
};

export const MyTasksSection = ({
  base,
  tasks,
  query,
}: {
  base: string;
  tasks: TaskItem[];
  query: PanelQuery;
}) => (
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
          {tasks.length}
        </span>
      </h2>
      <Link
        to={`${base}/tasks`}
        className="text-[13px] font-medium text-[var(--app-accent)] hover:text-[var(--app-accent-hover)] transition-colors"
      >
        View all →
      </Link>
    </div>
    <TasksBody base={base} tasks={tasks} query={query} />
  </section>
);

const ActivityRow = ({
  event,
  showConnector,
}: {
  event: EventItem;
  showConnector: boolean;
}) => (
  <li className="relative">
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
          <span className="font-medium text-stone-900">{event.actor.fullName}</span>{" "}
          {event.action}
        </p>
        {event.resource && (
          <p className="text-[13px] text-stone-500 mt-0.5">
            <span className="font-medium text-stone-700">"{event.resource.title}"</span>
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

const ActivityBody = ({
  events,
  query,
}: {
  events: EventItem[];
  query: PanelQuery;
}) => {
  if (query.isPending) {
    return (
      <div className="flex items-center gap-2 py-8 text-xs text-stone-500" aria-busy="true">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading activity…
      </div>
    );
  }
  if (query.isError) {
    return (
      <SectionError
        sectionName="activity"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (events.length === 0) {
    return (
      <EmptySmall
        icon={ActivityIcon}
        title="No activity recorded yet"
        subtitle="Activity will appear here as your team works."
      />
    );
  }
  return (
    <ol>
      {events.map((event, idx) => (
        <ActivityRow
          key={event.id}
          event={event}
          showConnector={idx < events.length - 1}
        />
      ))}
    </ol>
  );
};

export const ActivitySection = ({
  base,
  events,
  query,
}: {
  base: string;
  events: EventItem[];
  query: PanelQuery;
}) => (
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
    <ActivityBody events={events} query={query} />
  </section>
);
