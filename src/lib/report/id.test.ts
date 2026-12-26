import { describe, expect, it } from "vitest";
import { isValidReportId, newReportId } from "./id";

describe("report ids", () => {
  it("are 16 URL-safe characters and unique across many draws", () => {
    const ids = Array.from({ length: 2000 }, () => newReportId());
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{16}$/);
  });

  it("rejects anything that is not a well-formed id, including path tricks", () => {
    for (const bad of ["", "abc", "1", "../../etc/passwd", "AAAAAAAAAAAAAAA!", "AAAAAAAAAAAAAAAAA", "AAAAAAAA AAAAAAAA"]) {
      expect(isValidReportId(bad), bad).toBe(false);
    }
    expect(isValidReportId(newReportId())).toBe(true);
  });
});
