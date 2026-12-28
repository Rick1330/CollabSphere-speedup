import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MetaStat } from "./page-header";

describe("MetaStat singularization", () => {
  const cases: Array<{
    label: string;
    singular?: string;
    value?: string | number;
    expected: string;
  }> = [
    // label alone is never pluralized/stripped — only `singular` is used at 1.
    { label: "status", value: 1, expected: "status" },
    { label: "members", value: 1, expected: "members" },
    { label: "address", value: 1, expected: "address" },
    // Explicit singular is used only when value === 1.
    { label: "members", singular: "member", value: 1, expected: "member" },
    { label: "members", singular: "member", value: 0, expected: "members" },
    { label: "members", singular: "member", value: 2, expected: "members" },
    { label: "members", singular: "member", value: 4, expected: "members" },
    { label: "people", singular: "person", value: 1, expected: "person" },
    { label: "people", singular: "person", value: 3, expected: "people" },
    // Missing value never uses singular.
    { label: "members", value: undefined, expected: "members" },
    { label: "status", value: undefined, expected: "status" },
    { label: "members", singular: "member", value: undefined, expected: "members" },
  ];

  for (const { label, singular, value, expected } of cases) {
    it(`renders "${expected}" for label="${label}" singular=${JSON.stringify(singular)} value=${String(value)}`, () => {
      render(<MetaStat label={label} singular={singular} value={value} />);
      expect(screen.getByText(expected)).toBeInTheDocument();
      if (value !== undefined) {
        expect(screen.getByText(String(value))).toBeInTheDocument();
      }
    });
  }
});
