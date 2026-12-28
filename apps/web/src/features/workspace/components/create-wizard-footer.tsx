import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WizardStep } from "./create-wizard-config";

export const WizardFooter = ({
  currentStep,
  canContinue,
  isCreating,
  hasError,
  onBack,
}: {
  currentStep: WizardStep;
  canContinue: boolean;
  isCreating: boolean;
  hasError: boolean;
  onBack: () => void;
}) => {
  const cancelButton = isCreating ? (
    <Button type="button" variant="ghost" disabled>
      Cancel
    </Button>
  ) : (
    <Button type="button" variant="ghost" asChild>
      <Link to="/workspaces">Cancel</Link>
    </Button>
  );

  return (
    <footer className="flex flex-col-reverse gap-3 border-t border-stone-200 bg-stone-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <div className="flex flex-wrap items-center gap-2">
        {currentStep === 1 && cancelButton}
        {currentStep >= 2 && currentStep <= 3 && (
          <Button type="button" variant="outline" onClick={onBack} disabled={isCreating}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>
        )}
        {currentStep === 4 && (
          <>
            <Button type="button" variant="outline" onClick={onBack} disabled={isCreating}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
            {cancelButton}
          </>
        )}
      </div>

      {currentStep < 4 ? (
        <Button type="submit" size="lg" disabled={!canContinue}>
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button type="submit" size="lg" disabled={!canContinue} aria-busy={isCreating || undefined}>
          {isCreating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating workspace…
            </>
          ) : hasError ? (
            <>
              Retry
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          ) : (
            <>
              Create workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>
      )}
    </footer>
  );
};
