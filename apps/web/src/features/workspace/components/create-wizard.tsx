import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { createWorkspace, listMineWorkspaceRows } from "@/api/adapters/workspaces";
import {
  listWorkspaceTemplatesStrict,
  type WorkspaceTemplate,
} from "@/api/adapters/templates";
import {
  STEP_COPY,
  TYPE_CATEGORIES,
  WIZARD_STEPS,
  describeCreateError,
  pluralize,
  validateWorkspaceName,
  type WizardData,
  type WizardStep,
  type WorkspaceType,
} from "./create-wizard-config";
import { WizardSidebar } from "./create-wizard-sidebar";
import { StepDetails } from "./create-wizard-details";
import { StepType } from "./create-wizard-type";
import { StepTemplate } from "./create-wizard-template";
import { StepReview } from "./create-wizard-review";
import { TemplatePreviewDialog } from "./create-wizard-preview-dialog";
import { WizardFooter } from "./create-wizard-footer";

const FOCUS_RING =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-teal-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cs-surface)]";

export const CreateWorkspaceWizard = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion() ?? false;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);
  const isMountedRef = useRef(true);

  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [data, setData] = useState<WizardData>({
    name: "",
    description: "",
    icon: "",
    type: null,
    templateId: null,
    templateName: null,
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<WorkspaceTemplate | null>(null);

  const {
    data: templateCounts,
    isPending: countsPending,
    isError: countsError,
  } = useQuery({
    queryKey: ["templates", "workspace", "counts"],
    queryFn: async () => {
      const entries = await Promise.all(
        TYPE_CATEGORIES.map(
          async (category) =>
            [category, (await listWorkspaceTemplatesStrict(category)).length] as const,
        ),
      );
      return Object.fromEntries(entries) as Record<WorkspaceType, number>;
    },
  });

  const {
    data: templates = [],
    isPending: templatesPending,
    isError: templatesError,
    refetch: refetchTemplates,
  } = useQuery({
    queryKey: ["templates", "workspace", data.type],
    queryFn: () => listWorkspaceTemplatesStrict(data.type as WorkspaceType),
    enabled: Boolean(data.type),
  });

  const { data: workspaceRows } = useQuery({
    queryKey: ["workspaces", "mine", "names"],
    queryFn: listMineWorkspaceRows,
    staleTime: 30_000,
  });

  const trimmedName = data.name.trim().toLowerCase();
  const duplicateNameWarning =
    trimmedName.length >= 3 &&
    (workspaceRows ?? []).some((row) => row.workspace.name.trim().toLowerCase() === trimmedName);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }, [currentStep, reduceMotion]);

  useEffect(() => {
    if (currentStep === 3 && data.type === null) setCurrentStep(2);
  }, [currentStep, data.type]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const updateData = (partial: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...partial }));
    setServerError(null);
  };

  const goNext = () => setCurrentStep((step) => Math.min(step + 1, 4) as WizardStep);
  const goBack = () => {
    if (isCreating) return;
    setCurrentStep((step) => Math.max(step - 1, 1) as WizardStep);
  };
  const goToStep = (step: WizardStep) => {
    if (isCreating) return;
    if (step <= currentStep) setCurrentStep(step);
  };

  const selectType = (type: WorkspaceType) => {
    if (isCreating) return;
    updateData({
      type,
      templateId: null,
      templateName: null,
      templatePreview: undefined,
    });
  };

  const selectTemplate = (template: WorkspaceTemplate) => {
    if (isCreating) return;
    updateData({
      templateId: template.id,
      templateName: template.name,
      templatePreview: template.preview,
    });
  };

  const skipTemplate = () => {
    if (isCreating) return;
    updateData({
      templateId: null,
      templateName: null,
      templatePreview: undefined,
    });
    setCurrentStep(4);
  };

  const canContinue =
    currentStep === 1
      ? validateWorkspaceName(data.name) === null
      : currentStep === 2
        ? data.type !== null
        : currentStep === 3
          ? data.templateId !== null
          : !isCreating;

  const handleCreate = async () => {
    setServerError(null);
    if (!data.type || isCreating) return;
    setIsCreating(true);
    try {
      const ws = await createWorkspace({
        name: data.name.trim(),
        description: data.description.trim() || undefined,
        icon: data.icon.trim() || undefined,
        type: data.type,
        templateId: data.templateId ?? undefined,
      });
      if (!isMountedRef.current) return;
      const seededFolders = data.templatePreview?.folders.length ?? 0;
      const seededDocs = data.templatePreview?.documents.length ?? 0;
      toast.success(`"${ws.name}" is ready`, {
        description:
          seededFolders + seededDocs > 0
            ? `Includes ${pluralize(seededFolders, "folder")} and ${pluralize(seededDocs, "starter document")}.`
            : "An empty workspace, ready for you to shape.",
      });
      navigate(`/w/${ws.id}`);
    } catch (err) {
      if (!isMountedRef.current) return;
      setServerError(describeCreateError(err));
    } finally {
      if (isMountedRef.current) setIsCreating(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (currentStep < 4) {
      if (canContinue) goNext();
      return;
    }
    if (!isCreating) void handleCreate();
  };

  const stepMeta = STEP_COPY[currentStep];
  const stepLabel = WIZARD_STEPS[currentStep - 1].label;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--app-bg)]">
      <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
        <div className="mb-6">
          {isCreating ? (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 text-sm text-stone-500"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Workspaces
            </span>
          ) : (
            <Link
              to="/workspaces"
              className={`inline-flex items-center gap-1.5 text-sm text-stone-600 transition-colors hover:text-stone-900 ${FOCUS_RING}`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Workspaces
            </Link>
          )}
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <WizardSidebar currentStep={currentStep} data={data} onGoToStep={goToStep} />

          <form
            noValidate
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card"
          >
            <header className="border-b border-stone-200 px-6 py-6 sm:px-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-700">
                Step {currentStep} of 4 · {stepLabel}
              </p>
              <h2
                id="wizard-step-heading"
                tabIndex={-1}
                ref={headingRef}
                className="mt-2 font-serif text-2xl leading-tight tracking-tight text-stone-900 outline-none sm:text-[28px]"
              >
                {stepMeta.title}
              </h2>
              <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-stone-600">
                {stepMeta.dek}
              </p>
            </header>

            <div className="px-6 py-6 sm:px-8">
              <motion.div
                key={currentStep}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.32, 0.72, 0, 1] }}
              >
                {currentStep === 1 && (
                  <StepDetails
                    data={data}
                    duplicateNameWarning={duplicateNameWarning}
                    onChange={updateData}
                  />
                )}
                {currentStep === 2 && (
                  <StepType
                    selectedType={data.type}
                    templateCounts={countsError ? undefined : templateCounts}
                    countsPending={countsPending}
                    countsError={countsError}
                    onSelect={selectType}
                  />
                )}
                {currentStep === 3 && (
                  <StepTemplate
                    workspaceType={data.type ?? "general"}
                    selectedTemplateId={data.templateId}
                    templates={templates}
                    isPending={templatesPending}
                    isError={templatesError}
                    onRetry={() => void refetchTemplates()}
                    onSelect={selectTemplate}
                    onPreview={setPreviewTemplate}
                    onSkip={skipTemplate}
                  />
                )}
                {currentStep === 4 && (
                  <StepReview
                    data={data}
                    serverError={serverError}
                    onEdit={goToStep}
                    disabled={isCreating}
                  />
                )}
              </motion.div>
            </div>

            <WizardFooter
              currentStep={currentStep}
              canContinue={canContinue}
              isCreating={isCreating}
              hasError={serverError !== null}
              onBack={goBack}
            />

            <div aria-live="polite" className="sr-only">
              Step {currentStep} of 4: {stepLabel}
            </div>
          </form>
        </div>
      </div>

      <TemplatePreviewDialog
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        onUse={(template) => {
          selectTemplate(template);
          setPreviewTemplate(null);
          goNext();
        }}
      />
    </div>
  );
};
