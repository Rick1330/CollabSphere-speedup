import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WIZARD_STEPS,
  workspaceTypeLabel,
  type WizardData,
  type WizardStep,
} from "./create-wizard-config";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-teal-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cs-surface)] rounded-lg";

type StepState = "completed" | "current" | "future";

function stepState(stepNumber: number, currentStep: WizardStep): StepState {
  if (stepNumber < currentStep) return "completed";
  if (stepNumber === currentStep) return "current";
  return "future";
}

function circleClassName(state: StepState): string {
  if (state === "current") {
    return "border-transparent bg-[var(--cs-teal-primary)] text-[var(--cs-surface)]";
  }
  if (state === "completed") return "border-teal-200 bg-teal-50 text-teal-700";
  return "border-stone-200 bg-white text-stone-500";
}

function labelClassName(state: StepState): string {
  if (state === "future") return "text-stone-500";
  return "text-stone-900";
}

const SidebarHeader = () => (
  <>
    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-700">
      New workspace
    </p>
    <h1 className="mt-2 font-serif text-3xl tracking-tight text-stone-900">
      Create a workspace
    </h1>
    <p className="mt-2 text-sm leading-relaxed text-stone-600">
      Four short steps. You can rename the workspace and update its details later.
    </p>
  </>
);

const StepCircle = ({ state, number }: { state: StepState; number: WizardStep }) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
      circleClassName(state),
    )}
  >
    {state === "completed" ? <Check className="h-3.5 w-3.5" /> : number}
  </span>
);

const StepBody = ({
  state,
  label,
  hint,
}: {
  state: StepState;
  label: string;
  hint: string;
}) => (
  <span className="min-w-0">
    <span className={cn("block text-sm font-medium", labelClassName(state))}>{label}</span>
    <span className="mt-0.5 block text-[12px] leading-snug text-stone-500">{hint}</span>
  </span>
);

const SidebarStep = ({
  step,
  state,
  onGoToStep,
}: {
  step: (typeof WIZARD_STEPS)[number];
  state: StepState;
  onGoToStep: (step: WizardStep) => void;
}) => {
  const content = (
    <>
      <StepCircle state={state} number={step.number} />
      <StepBody state={state} label={step.label} hint={step.hint} />
    </>
  );

  return (
    <li aria-current={state === "current" ? "step" : undefined}>
      {state === "completed" ? (
        <button
          type="button"
          onClick={() => onGoToStep(step.number)}
          className={cn(
            "flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-stone-50",
            FOCUS_RING,
          )}
        >
          {content}
        </button>
      ) : (
        <div className="flex items-start gap-3 px-2 py-2">{content}</div>
      )}
    </li>
  );
};

const StepNav = ({
  currentStep,
  onGoToStep,
}: {
  currentStep: WizardStep;
  onGoToStep: (step: WizardStep) => void;
}) => (
  <nav aria-label="Creation steps" className="mt-8 hidden lg:block">
    <ol className="space-y-1">
      {WIZARD_STEPS.map((step) => (
        <SidebarStep
          key={step.number}
          step={step}
          state={stepState(step.number, currentStep)}
          onGoToStep={onGoToStep}
        />
      ))}
    </ol>
  </nav>
);

function templateSummaryValue(data: WizardData): string {
  if (data.templateName) return data.templateName;
  if (data.type) return "No template";
  return "Not set";
}

function buildSummaryRows(data: WizardData): Array<{ label: string; value: string }> {
  return [
    { label: "Name", value: data.name.trim() || "Not set" },
    { label: "Type", value: workspaceTypeLabel(data.type) },
    { label: "Template", value: templateSummaryValue(data) },
  ];
}

const SummaryCard = ({ data }: { data: WizardData }) => (
  <div className="mt-6 hidden rounded-lg border border-stone-200 bg-stone-50/60 p-4 lg:block">
    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">Summary</p>
    <dl className="mt-3 space-y-2">
      {buildSummaryRows(data).map((row) => (
        <div key={row.label} className="flex items-baseline gap-3">
          <dt className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-stone-500">
            {row.label}
          </dt>
          <dd
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              row.value === "Not set" ? "text-stone-500" : "text-stone-900",
            )}
            title={row.value}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

export const WizardSidebar = ({
  currentStep,
  data,
  onGoToStep,
}: {
  currentStep: WizardStep;
  data: WizardData;
  onGoToStep: (step: WizardStep) => void;
}) => (
  <aside className="min-w-0 self-start lg:sticky lg:top-8">
    <SidebarHeader />
    <StepNav currentStep={currentStep} onGoToStep={onGoToStep} />
    <SummaryCard data={data} />
  </aside>
);
