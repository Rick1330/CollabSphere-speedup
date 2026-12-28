import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import {
  describeCreateError,
  pluralize,
  singleEmoji,
  validateWorkspaceName,
  workspaceTypeLabel,
} from "./create-wizard-config";

describe("validateWorkspaceName", () => {
  it("requires a non-empty name", () => {
    expect(validateWorkspaceName("")).toBe("Enter a workspace name.");
    expect(validateWorkspaceName("   ")).toBe("Enter a workspace name.");
  });

  it("requires at least 3 characters after trimming", () => {
    expect(validateWorkspaceName("a")).toBe("Use at least 3 characters.");
    expect(validateWorkspaceName("  ab  ")).toBe("Use at least 3 characters.");
    expect(validateWorkspaceName("abc")).toBeNull();
    expect(validateWorkspaceName("  abc  ")).toBeNull();
  });

  it("rejects names over 60 characters and accepts exactly 60", () => {
    expect(validateWorkspaceName("a".repeat(60))).toBeNull();
    expect(validateWorkspaceName("a".repeat(61))).toBe("Use at most 60 characters.");
  });
});

describe("pluralize", () => {
  it("uses the singular only for exactly 1", () => {
    expect(pluralize(0, "folder")).toBe("0 folders");
    expect(pluralize(1, "folder")).toBe("1 folder");
    expect(pluralize(2, "folder")).toBe("2 folders");
  });

  it("supports an explicit plural form", () => {
    expect(pluralize(1, "starter document")).toBe("1 starter document");
    expect(pluralize(3, "starter document")).toBe("3 starter documents");
    expect(pluralize(2, "child", "children")).toBe("2 children");
  });
});

describe("singleEmoji", () => {
  it("returns an empty string for blank input", () => {
    expect(singleEmoji("")).toBe("");
    expect(singleEmoji("   ")).toBe("");
  });

  it("keeps a surrogate-pair emoji intact", () => {
    const result = singleEmoji("📦");
    expect(result).toBe("📦");
    expect(Array.from(result)).toHaveLength(1);
  });

  it("trims surrounding whitespace and keeps the last code point", () => {
    expect(singleEmoji("  🎓  ")).toBe("🎓");
    expect(singleEmoji("📦🎓")).toBe("🎓");
    expect(singleEmoji("abc📦")).toBe("📦");
  });

  it("keeps full grapheme clusters intact (selectors, ZWJ, flags, skin tones, keycaps)", () => {
    const cases = ["⚙️", "👨‍👩‍👧", "🇩🇪", "👍🏽", "1️⃣"];
    for (const emoji of cases) {
      expect(singleEmoji(emoji)).toBe(emoji);
    }
  });

  it("falls back to code-point cluster walking when Intl.Segmenter is unavailable", () => {
    const intl = Intl as unknown as { Segmenter?: unknown };
    const original = intl.Segmenter;
    intl.Segmenter = undefined;
    try {
      const cases = ["📦", "⚙️", "👨‍👩‍👧", "🇩🇪", "👍🏽", "1️⃣"];
      for (const emoji of cases) {
        expect(singleEmoji(emoji)).toBe(emoji);
      }
      expect(singleEmoji("  🎓  ")).toBe("🎓");
      expect(singleEmoji("📦🎓")).toBe("🎓");
      expect(singleEmoji("")).toBe("");
    } finally {
      intl.Segmenter = original;
    }
  });
});

describe("workspaceTypeLabel", () => {
  it("maps each workspace type to its display label", () => {
    expect(workspaceTypeLabel("professional")).toBe("Professional");
    expect(workspaceTypeLabel("academic")).toBe("Academic");
    expect(workspaceTypeLabel("general")).toBe("General");
  });

  it("returns Not set when no type is selected", () => {
    expect(workspaceTypeLabel(null)).toBe("Not set");
  });
});

describe("describeCreateError", () => {
  const cases: Array<{
    name: string;
    error: unknown;
    expected: string;
  }> = [
    {
      name: "WORKSPACE_LIMIT_REACHED",
      error: new ApiError(403, "limit", undefined, "WORKSPACE_LIMIT_REACHED"),
      expected:
        "You've reached the limit of 20 workspaces. Archive or leave one before creating another.",
    },
    {
      name: "WORKSPACE_NAME_CONFLICT",
      error: new ApiError(409, "conflict", undefined, "WORKSPACE_NAME_CONFLICT"),
      expected:
        "You already have a workspace with this name. Pick a different name or open the existing one from Workspaces.",
    },
    {
      name: "TEMPLATE_NOT_FOUND",
      error: new ApiError(404, "missing", undefined, "TEMPLATE_NOT_FOUND"),
      expected:
        "That template is no longer available. Go back and choose another template.",
    },
    {
      name: "TEMPLATE_CATEGORY_MISMATCH",
      error: new ApiError(400, "mismatch", undefined, "TEMPLATE_CATEGORY_MISMATCH"),
      expected:
        "That template doesn't match the selected workspace type. Go back and choose another template.",
    },
    {
      name: "TEMPLATE_INVALID",
      error: new ApiError(422, "invalid", undefined, "TEMPLATE_INVALID"),
      expected:
        "That template couldn't be applied. Choose a different template or start from a blank workspace.",
    },
    {
      name: "IDEMPOTENCY_CONFLICT",
      error: new ApiError(409, "conflict", undefined, "IDEMPOTENCY_CONFLICT"),
      expected: "That request collided with an earlier one. Please try again.",
    },
    {
      name: "500 ApiError",
      error: new ApiError(500, "boom"),
      expected:
        "The server couldn't create the workspace. Your details are safe — try again in a moment.",
    },
    {
      name: "503 ApiError with unknown code",
      error: new ApiError(503, "unavailable", undefined, "SERVICE_UNAVAILABLE"),
      expected:
        "The server couldn't create the workspace. Your details are safe — try again in a moment.",
    },
    {
      name: "unknown ApiError code below 500",
      error: new ApiError(400, "bad request", undefined, "SOMETHING_ELSE"),
      expected: "We couldn't create the workspace. Please try again.",
    },
    {
      name: "non-ApiError",
      error: new Error("network down"),
      expected: "We couldn't create the workspace. Please try again.",
    },
    {
      name: "non-error value",
      error: "nope",
      expected: "We couldn't create the workspace. Please try again.",
    },
  ];

  for (const { name, error, expected } of cases) {
    it(`maps ${name}`, () => {
      expect(describeCreateError(error)).toBe(expected);
    });
  }
});
