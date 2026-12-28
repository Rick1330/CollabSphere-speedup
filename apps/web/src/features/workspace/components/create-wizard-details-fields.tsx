import { useState } from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  FIELD_CLASS,
  ICON_CHOICES,
  TEXTAREA_CLASS,
  singleEmoji,
  validateWorkspaceName,
  type WizardData,
} from "./create-wizard-config";

type FieldChange = (partial: Partial<WizardData>) => void;

const ICON_BUTTON =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg border text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-teal-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cs-surface)]";

function buildNameDescribedBy(showError: boolean, showWarning: boolean): string {
  const ids = ["ws-name-hint", "ws-name-count"];
  if (showError) ids.push("ws-name-error");
  if (showWarning) ids.push("ws-name-warning");
  return ids.join(" ");
}

const NameError = ({ message }: { message: string }) => (
  <p
    id="ws-name-error"
    role="alert"
    className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-red-700"
  >
    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    {message}
  </p>
);

const DuplicateNameWarning = () => (
  <p
    id="ws-name-warning"
    role="status"
    className="mt-1.5 flex items-center gap-1.5 text-[13px] text-amber-700"
  >
    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    You already have a workspace with this name.
  </p>
);

export const NameField = ({
  value,
  duplicateNameWarning,
  onChange,
}: {
  value: string;
  duplicateNameWarning: boolean;
  onChange: FieldChange;
}) => {
  const [nameTouched, setNameTouched] = useState(false);
  const nameError = validateWorkspaceName(value);
  const showNameError = nameTouched && nameError !== null;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="ws-name" className="text-sm font-medium text-stone-900">
          Workspace name
        </Label>
        <span id="ws-name-count" className="font-mono text-xs tabular-nums text-stone-500">
          {value.length}/60
        </span>
      </div>
      <Input
        id="ws-name"
        maxLength={60}
        autoFocus
        autoComplete="off"
        placeholder="e.g. Product Launch"
        value={value}
        onChange={(e) => onChange({ name: e.target.value })}
        onBlur={() => setNameTouched(true)}
        aria-invalid={showNameError || undefined}
        aria-describedby={buildNameDescribedBy(showNameError, duplicateNameWarning)}
        className={cn(FIELD_CLASS, "mt-1.5", showNameError && "border-[var(--cs-red)]")}
      />
      <p id="ws-name-hint" className="mt-1.5 text-[13px] text-stone-500">
        3–60 characters. You can rename it later.
      </p>
      {showNameError && <NameError message={nameError} />}
      {duplicateNameWarning && <DuplicateNameWarning />}
    </div>
  );
};

export const DescriptionField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: FieldChange;
}) => (
  <div>
    <Label htmlFor="ws-desc" className="text-sm font-medium text-stone-900">
      Description <span className="ml-1 font-normal text-stone-500">Optional</span>
    </Label>
    <Textarea
      id="ws-desc"
      rows={3}
      maxLength={280}
      placeholder="One sentence about what belongs here (optional)"
      value={value}
      onChange={(e) => onChange({ description: e.target.value })}
      aria-describedby="ws-desc-hint"
      className={cn(TEXTAREA_CLASS, "mt-1.5")}
    />
    <div id="ws-desc-hint" className="mt-1.5 flex items-baseline justify-between gap-3">
      <span className="text-[13px] text-stone-500">Up to 280 characters.</span>
      <span className="font-mono text-xs tabular-nums text-stone-500">{value.length}/280</span>
    </div>
  </div>
);

const EmojiGrid = ({
  selected,
  onChange,
}: {
  selected: string;
  onChange: FieldChange;
}) => (
  <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
    {ICON_CHOICES.map((emoji) => (
      <button
        key={emoji}
        type="button"
        aria-label={`Use ${emoji} icon`}
        aria-pressed={selected === emoji}
        onClick={() => onChange({ icon: emoji })}
        className={cn(
          ICON_BUTTON,
          selected === emoji
            ? "border-teal-300 bg-teal-50"
            : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50",
        )}
      >
        {emoji}
      </button>
    ))}
  </div>
);

export const IconField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: FieldChange;
}) => (
  <div>
    <Label htmlFor="ws-icon" className="text-sm font-medium text-stone-900">
      Icon <span className="ml-1 font-normal text-stone-500">Optional</span>
    </Label>
    <div className="mt-1.5 flex items-center gap-3">
      <Input
        id="ws-icon"
        inputMode="text"
        placeholder="🙂"
        value={value}
        maxLength={12}
        onChange={(e) => onChange({ icon: singleEmoji(e.target.value) })}
        aria-describedby="ws-icon-hint"
        className={cn(FIELD_CLASS, "w-16 shrink-0 px-0 text-center text-xl")}
      />
      <span id="ws-icon-hint" className="text-[13px] text-stone-500">
        Pick one below or type an emoji.
      </span>
    </div>
    <EmojiGrid selected={value} onChange={onChange} />
    {value && (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2"
        onClick={() => onChange({ icon: "" })}
      >
        Remove icon
      </Button>
    )}
  </div>
);
