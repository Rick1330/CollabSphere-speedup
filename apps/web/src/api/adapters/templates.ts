/**
 * Templates API adapter — catalog reads from Nest `GET /api/v1/templates`.
 */
import { request } from "@/api/client";
import { parseApiListEnvelope } from "@/api/client/envelope";
import {
  DOCUMENT_TEMPLATES,
  getDocumentTemplate,
  type DocumentTemplate,
  type WorkspaceTemplate,
  type TemplateCategory,
} from "@/lib/mock-templates";
import { isLegacyWorkspaceTemplateId } from "@/lib/legacy-workspace-template-ids";

export type { WorkspaceTemplate, DocumentTemplate, TemplateCategory };
export {
  buildDocumentSeed,
  stashPendingDoc,
  readPendingDoc,
  clearPendingDoc,
} from "@/lib/mock-template-seed";

export { getDocumentTemplate, DOCUMENT_TEMPLATES };

type ApiTemplateRow = {
  id: string;
  kind: string;
  category: string;
  subCategory?: string | null;
  name: string;
  description?: string | null;
  content?: unknown;
};

type ParsedWorkspacePreview = {
  folders: string[];
  documents: { title: string; folder: string }[];
  taskColumns: string[];
  submissionWorkflowEnabled: boolean;
  roleLabel: string;
  ownerRoleLabel: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> | null =>
  isRecord(value) ? value : null;

const isNonEmpty = (value: string): boolean => value.length > 0;
const hasDocumentTitle = (doc: { title: string }): boolean => doc.title.length > 0;

function trimmedString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  if (typeof value !== "string") return "";
  return value.trim();
}

function parseNamedList(source: unknown): string[] {
  if (!Array.isArray(source)) return [];
  return source
    .filter(isRecord)
    .map((entry) => trimmedString(entry, "name"))
    .filter(isNonEmpty);
}

function parseDocumentEntry(entry: Record<string, unknown>): { title: string; folder: string } {
  return {
    title: trimmedString(entry, "title"),
    folder: trimmedString(entry, "folderKey"),
  };
}

function parseDocumentList(source: unknown): { title: string; folder: string }[] {
  if (!Array.isArray(source)) return [];
  return source.filter(isRecord).map(parseDocumentEntry).filter(hasDocumentTitle);
}

function parseRoleLabel(
  roleLabels: Record<string, unknown> | null,
  key: string,
  fallback: string,
): string {
  if (!roleLabels) return fallback;
  const value = trimmedString(roleLabels, key);
  if (value.length === 0) return fallback;
  return value;
}

function parseSubmissionWorkflowEnabled(
  workspaceSettings: Record<string, unknown> | null,
): boolean {
  if (!workspaceSettings) return false;
  return workspaceSettings.submissionWorkflowEnabled === true;
}

function getWorkspaceRecord(content: unknown): Record<string, unknown> | null {
  const root = asRecord(content);
  if (!root) return null;
  const structure = asRecord(root.structure);
  if (!structure) return null;
  return asRecord(structure.workspace);
}

function emptyWorkspacePreview(): ParsedWorkspacePreview {
  return {
    folders: [],
    documents: [],
    taskColumns: [],
    submissionWorkflowEnabled: false,
    roleLabel: "MEMBER",
    ownerRoleLabel: "Owner",
  };
}

function parseWorkspacePreviewFromContent(content: unknown): ParsedWorkspacePreview {
  const workspace = getWorkspaceRecord(content);
  if (!workspace) return emptyWorkspacePreview();

  const taskBoard = asRecord(workspace.taskBoard);
  const defaults = asRecord(workspace.defaults);
  const roleLabels = defaults ? asRecord(defaults.roleLabels) : null;
  const workspaceSettings = defaults ? asRecord(defaults.workspaceSettings) : null;

  return {
    folders: parseNamedList(workspace.folders),
    documents: parseDocumentList(workspace.documents),
    taskColumns: parseNamedList(taskBoard ? taskBoard.columns : undefined),
    submissionWorkflowEnabled: parseSubmissionWorkflowEnabled(workspaceSettings),
    roleLabel: parseRoleLabel(roleLabels, "MEMBER", "MEMBER"),
    ownerRoleLabel: parseRoleLabel(roleLabels, "OWNER", "Owner"),
  };
}

function mapDocumentTemplate(row: ApiTemplateRow): DocumentTemplate {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    category: "writing",
    estReadMin: 5,
    preview: { sections: [row.name] },
  };
}

function mapWorkspaceTemplate(row: ApiTemplateRow): WorkspaceTemplate {
  const preview = parseWorkspacePreviewFromContent(row.content);
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    category: row.category as TemplateCategory,
    tagline: row.description ?? row.name,
    preview: {
      folders: preview.folders,
      documents: preview.documents,
      taskColumns: preview.taskColumns,
      settings: {
        submissionWorkflowEnabled: preview.submissionWorkflowEnabled,
        roleLabel: preview.roleLabel,
        ownerRoleLabel: preview.ownerRoleLabel,
      },
    },
  };
}

export async function listDocumentTemplatesFromApi(
  workspaceType: TemplateCategory,
): Promise<DocumentTemplate[]> {
  try {
    const payload = await request<unknown>(
      `/templates?kind=document&category=${encodeURIComponent(workspaceType)}`,
    );
    const { items } = parseApiListEnvelope<ApiTemplateRow>(payload);
    const blank: DocumentTemplate = {
      id: "doc-blank",
      name: "Blank document",
      description: "Start from an empty page.",
      category: "writing",
      estReadMin: 1,
      preview: { sections: [] },
    };
    if (items.length === 0) {
      return [
        blank,
        ...DOCUMENT_TEMPLATES.filter((t) => t.id === "doc-blank" || t.category === "writing"),
      ];
    }
    return [blank, ...items.map(mapDocumentTemplate)];
  } catch {
    return DOCUMENT_TEMPLATES;
  }
}

async function fetchWorkspaceTemplates(
  workspaceType: TemplateCategory,
): Promise<WorkspaceTemplate[]> {
  const payload = await request<unknown>(
    `/templates?kind=workspace&category=${encodeURIComponent(workspaceType)}`,
  );
  const { items } = parseApiListEnvelope<ApiTemplateRow>(payload);
  return items
    .filter((row) => !isLegacyWorkspaceTemplateId(row.id))
    .map(mapWorkspaceTemplate);
}

export async function listWorkspaceTemplatesFromApi(
  workspaceType: TemplateCategory,
): Promise<WorkspaceTemplate[]> {
  try {
    return await fetchWorkspaceTemplates(workspaceType);
  } catch {
    return [];
  }
}

export async function listWorkspaceTemplatesStrict(
  workspaceType: TemplateCategory,
): Promise<WorkspaceTemplate[]> {
  return fetchWorkspaceTemplates(workspaceType);
}
