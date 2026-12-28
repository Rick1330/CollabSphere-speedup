/**
 * Create-workspace wizard — shared types, step copy, field classes, and pure helpers.
 */
import { GraduationCap, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { ApiError } from "@/api/client";
import type { TemplateCategory, WorkspaceTemplate } from "@/api/adapters/templates";

export type WizardStep = 1 | 2 | 3 | 4;

export type WorkspaceType = TemplateCategory;

export type WizardData = {
  name: string;
  description: string;
  icon: string;
  type: WorkspaceType | null;
  templateId: string | null;
  templateName: string | null;
  templatePreview?: WorkspaceTemplate["preview"];
};

export const WIZARD_STEPS: ReadonlyArray<{ number: WizardStep; label: string; hint: string }> = [
  { number: 1, label: "Details", hint: "Name, description, and icon" },
  { number: 2, label: "Type", hint: "Professional, academic, or general" },
  { number: 3, label: "Template", hint: "The structure you start from" },
  { number: 4, label: "Review", hint: "Confirm and create" },
];

export const STEP_COPY: Record<WizardStep, { title: string; dek: string }> = {
  1: {
    title: "Name your workspace",
    dek: "A name is all you need to start. Add a short description and an icon so your team recognises it at a glance.",
  },
  2: {
    title: "Choose a workspace type",
    dek: "The type shapes role names, the task board defaults, and which templates you can pick.",
  },
  3: {
    title: "Pick a starting point",
    dek: "Templates lay out folders, starter documents, and task columns for you. Preview the structure before you choose.",
  },
  4: {
    title: "Review and create",
    dek: "Check the details below. Creating the workspace takes a moment.",
  },
};

export const TYPE_CATEGORIES: readonly WorkspaceType[] = [
  "professional",
  "academic",
  "general",
];

export const ICON_CHOICES: readonly string[] = [
  "📦",
  "🧠",
  "📝",
  "🚀",
  "🎓",
  "🔬",
  "💼",
  "⚙️",
  "📚",
  "🎯",
];

export const TYPE_OPTIONS: Array<{
  type: WorkspaceType;
  title: string;
  blurb: string;
  capabilities: string[];
  workflowNote: string;
  Icon: LucideIcon;
  tileClassName: string;
}> = [
  {
    type: "professional",
    title: "Professional",
    blurb: "For software teams, product squads, and client work.",
    capabilities: [
      "Sprint, milestone, and delivery boards",
      "Owner, Admin, Manager, and Member roles",
      "Product, engineering, and delivery templates",
    ],
    workflowNote: "Submission workflow off — direct publishing",
    Icon: ShieldCheck,
    tileClassName: "bg-teal-50 text-teal-700",
  },
  {
    type: "academic",
    title: "Academic",
    blurb: "For student projects, thesis groups, and supervised research.",
    capabilities: [
      "Supervisor review with submission states",
      "Supervisor, Student, and Reviewer roles",
      "Thesis, proposal, and lab report templates",
    ],
    workflowNote: "Submission workflow on — supervisor gates",
    Icon: GraduationCap,
    tileClassName: "bg-amber-50 text-amber-700",
  },
  {
    type: "general",
    title: "General",
    blurb: "A simple space for personal notes, side projects, and experiments.",
    capabilities: [
      "Light Todo / Doing / Done board",
      "Owner-only roles, no review chain",
      "Personal and blank templates",
    ],
    workflowNote: "No submission workflow",
    Icon: Sparkles,
    tileClassName: "bg-stone-100 text-stone-700",
  },
];

const FIELD_BASE =
  "w-full rounded-lg border-stone-300 bg-white px-3.5 text-[15px] text-stone-900 placeholder:text-stone-500 shadow-sm focus-visible:border-[var(--cs-teal-primary)] focus-visible:ring-2 focus-visible:ring-[var(--cs-teal-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cs-surface)]";

export const FIELD_CLASS = `h-11 ${FIELD_BASE}`;

export const TEXTAREA_CLASS = `min-h-[96px] py-3 leading-relaxed ${FIELD_BASE}`;

// Intl.Segmenter is not in the ES2020 type lib, so describe the bits we use.
type GraphemeSegmenter = {
  segment(input: string): Iterable<{ segment: string }>;
};
type GraphemeSegmenterCtor = new (
  locales?: string | string[],
  options?: { granularity: "grapheme" },
) => GraphemeSegmenter;

function isRegionalIndicator(codePoint: number): boolean {
  if (codePoint < 0x1f1e6) return false;
  return codePoint <= 0x1f1ff;
}

// Variation selectors, skin-tone modifiers, and the keycap mark attach to a base.
function isClusterExtender(codePoint: number): boolean {
  if (codePoint === 0xfe0f) return true;
  if (codePoint === 0xfe0e) return true;
  if (codePoint === 0x20e3) return true;
  if (codePoint < 0x1f3fb) return false;
  return codePoint <= 0x1f3ff;
}

const codePointAt = (unit: string): number => unit.codePointAt(0) ?? 0;

function findLastBaseIndex(units: string[]): number {
  let index = units.length - 1;
  while (index > 0) {
    if (!isClusterExtender(codePointAt(units[index]))) return index;
    index -= 1;
  }
  return index;
}

function isFlagPairAt(units: string[], index: number): boolean {
  if (index <= 0) return false;
  const current = codePointAt(units[index]);
  if (!isRegionalIndicator(current)) return false;
  return isRegionalIndicator(codePointAt(units[index - 1]));
}

function findZwjComponentStart(units: string[], index: number): number {
  let start = index - 2;
  while (start > 0) {
    if (!isClusterExtender(codePointAt(units[start]))) break;
    start -= 1;
  }
  return start;
}

function expandZwjChain(units: string[], startIndex: number): number {
  let index = startIndex;
  while (index >= 2) {
    if (units[index - 1] !== "\u200D") break;
    index = findZwjComponentStart(units, index);
  }
  return index;
}

/** Code-point fallback that keeps extenders, ZWJ sequences, and flag pairs intact. */
function lastGraphemeClusterFallback(trimmed: string): string {
  const units = Array.from(trimmed);
  let index = findLastBaseIndex(units);
  if (isFlagPairAt(units, index)) index -= 1;
  index = expandZwjChain(units, index);
  return units.slice(index).join("");
}

/** Keeps full grapheme clusters (emoji with selectors, ZWJ families, flags, skin tones). */
export function singleEmoji(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "";
  const SegmenterCtor = (Intl as unknown as { Segmenter?: GraphemeSegmenterCtor }).Segmenter;
  if (typeof SegmenterCtor === "function") {
    try {
      const segments = Array.from(
        new SegmenterCtor(undefined, { granularity: "grapheme" }).segment(trimmed),
      );
      const last = segments[segments.length - 1];
      if (last) return last.segment;
    } catch {
      // Fall through to the code-point walk below.
    }
  }
  return lastGraphemeClusterFallback(trimmed);
}

export function workspaceTypeLabel(type: WorkspaceType | null): string {
  if (type === "professional") return "Professional";
  if (type === "academic") return "Academic";
  if (type === "general") return "General";
  return "Not set";
}

export function validateWorkspaceName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "Enter a workspace name.";
  if (trimmed.length < 3) return "Use at least 3 characters.";
  if (trimmed.length > 60) return "Use at most 60 characters.";
  return null;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

const CREATE_ERROR_MESSAGES = new Map<string, string>([
  [
    "WORKSPACE_LIMIT_REACHED",
    "You've reached the limit of 20 workspaces. Archive or leave one before creating another.",
  ],
  [
    "WORKSPACE_NAME_CONFLICT",
    "You already have a workspace with this name. Pick a different name or open the existing one from Workspaces.",
  ],
  [
    "TEMPLATE_NOT_FOUND",
    "That template is no longer available. Go back and choose another template.",
  ],
  [
    "TEMPLATE_CATEGORY_MISMATCH",
    "That template doesn't match the selected workspace type. Go back and choose another template.",
  ],
  [
    "TEMPLATE_INVALID",
    "That template couldn't be applied. Choose a different template or start from a blank workspace.",
  ],
  ["IDEMPOTENCY_CONFLICT", "That request collided with an earlier one. Please try again."],
]);

const CREATE_SERVER_ERROR_MESSAGE =
  "The server couldn't create the workspace. Your details are safe — try again in a moment.";
const CREATE_FALLBACK_MESSAGE = "We couldn't create the workspace. Please try again.";

export function describeCreateError(error: unknown): string {
  if (!(error instanceof ApiError)) return CREATE_FALLBACK_MESSAGE;
  if (error.code !== undefined) {
    const mapped = CREATE_ERROR_MESSAGES.get(error.code);
    if (mapped) return mapped;
  }
  if (error.status >= 500) return CREATE_SERVER_ERROR_MESSAGE;
  return CREATE_FALLBACK_MESSAGE;
}
