import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WizardStep } from "./create-wizard-config";

const CancelButton = ({ isCreating }: { isCreating: boolean }) => {
  if (isCreating) {
    return (
      <Button type="button" variant="ghost" disabled>
        Cancel
      </Button>
    );
  }
  return (
    <Button type="button" variant="ghost" asChild>
      <Link to="/workspaces">Cancel</Link>
    </Button>
  );
};

const BackButton = ({ isCreating, onBack }: { isCreating: boolean; onBack: () => void }) => (
  <Button type="button" variant="outline" onClick={onBack} disabled={isCreating}>
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    Back
  </Button>
);

const FooterLeftActions = ({
  currentStep,
  isCreating,
  onBack,
}: {
  currentStep: WizardStep;
  isCreating: boolean;
  onBack: () => void;
}) => {
  if (currentStep === 1) return <CancelButton isCreating={isCreating} />;
  if (currentStep === 4) {
    return (
      <>
        <BackButton isCreating={isCreating} onBack={onBack} />
        <CancelButton isCreating={isCreating} />
      </>
    );
  }
  return <BackButton isCreating={isCreating} onBack={onBack} />;
};

const PrimaryActionContent = ({
  isCreating,
  hasError,
}: {
  isCreating: boolean;
  hasError: boolean;
}) => {
  if (isCreating) {
    return (
      <>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Creating workspace…
      </>
    );
  }
  if (hasError) {
    return (
      <>
        Retry
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </>
    );
  }
  return (
    <>
      Create workspace
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </>
  );
};

const PrimaryActionButton = ({
  currentStep,
  canContinue,
  isCreating,
  hasError,
}: {
  currentStep: WizardStep;
  canContinue: boolean;
  isCreating: boolean;
  hasError: boolean;
}) => {
  if (currentStep < 4) {
    return (
      <Button type="submit" size="lg" disabled={!canContinue}>
        Continue
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    );
  }
  return (
    <Button type="submit" size="lg" disabled={!canContinue} aria-busy={isCreating || undefined}>
      <PrimaryActionContent isCreating={isCreating} hasError={hasError} />
    </Button>
  );
};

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
}) => (
  <footer className="flex flex-col-reverse gap-3 border-t border-stone-200 bg-stone-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
    <div className="flex flex-wrap items-center gap-2">
      <FooterLeftActions currentStep={currentStep} isCreating={isCreating} onBack={onBack} />
    </div>
    <PrimaryActionButton
      currentStep={currentStep}
      canContinue={canContinue}
      isCreating={isCreating}
      hasError={hasError}
    />
  </footer>
);
