import type { WizardData, WizardStep } from "./create-wizard-config";
import { ReviewErrorAlert, ReviewSummary, WhatYouGet } from "./create-wizard-review-sections";

export interface StepReviewProps {
  data: WizardData;
  serverError: string | null;
  onEdit: (step: WizardStep) => void;
  disabled?: boolean;
}

export const StepReview = ({ data, serverError, onEdit, disabled }: StepReviewProps) => (
  <div>
    <ReviewSummary data={data} onEdit={onEdit} disabled={disabled} />
    <WhatYouGet preview={data.templatePreview} />
    {serverError && <ReviewErrorAlert message={serverError} />}
  </div>
);
