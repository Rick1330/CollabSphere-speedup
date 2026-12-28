import { useId } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GetStartedItem {
  id: string;
  label: string;
  description?: string;
  done: boolean;
  /** Link target for a pending item. */
  href?: string;
  /** Link text, defaults to "Open". */
  ctaLabel?: string;
}

interface GetStartedChecklistProps {
  items: GetStartedItem[];
  title?: string;
  className?: string;
}

export const GetStartedChecklist = ({
  items,
  title = "Get started",
  className,
}: GetStartedChecklistProps) => {
  const headingId = useId();
  const doneCount = items.filter((item) => item.done).length;
  const pct = items.length === 0 ? 0 : Math.round((doneCount / items.length) * 100);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "rounded-xl border border-stone-200 bg-white p-5 shadow-card",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-sm font-semibold text-stone-900">
          {title}
        </h2>
        <span className="font-mono text-[11px] tracking-wider uppercase text-stone-500">
          {doneCount} of {items.length} done
        </span>
      </div>

      <div
        className="mt-3 h-1.5 rounded-full bg-stone-100 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={doneCount}
        aria-label="Onboarding progress"
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: "var(--cs-teal-primary)" }}
        />
      </div>

      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-3">
            {item.done ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 flex-shrink-0"
                style={{ color: "var(--cs-teal-primary)" }}
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-4 w-4 flex-shrink-0 text-stone-400"
                aria-hidden="true"
              />
            )}
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  "text-sm",
                  item.done ? "text-stone-500" : "text-stone-900 font-medium",
                )}
              >
                {item.label}
                {item.done && <span className="sr-only"> (done)</span>}
              </p>
              {!item.done && item.description && (
                <p className="mt-0.5 text-xs text-stone-500">{item.description}</p>
              )}
              {!item.done && item.href && (
                <Link
                  to={item.href}
                  className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-teal-600 hover:text-teal-700 transition-colors"
                >
                  {item.ctaLabel ?? "Open"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
