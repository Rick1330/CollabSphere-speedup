import type { WizardData } from "./create-wizard-config";
import { DescriptionField, IconField, NameField } from "./create-wizard-details-fields";

export interface StepDetailsProps {
  data: WizardData;
  duplicateNameWarning: boolean;
  onChange: (partial: Partial<WizardData>) => void;
}

export const StepDetails = ({ data, duplicateNameWarning, onChange }: StepDetailsProps) => (
  <div className="space-y-8">
    <NameField
      value={data.name}
      duplicateNameWarning={duplicateNameWarning}
      onChange={onChange}
    />
    <DescriptionField value={data.description} onChange={onChange} />
    <IconField value={data.icon} onChange={onChange} />
  </div>
);
