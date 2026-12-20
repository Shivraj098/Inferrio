import { describe, expect, it } from "vitest";
import { isValidReportId, newReportId } from "./id";

describe("report ids", () => {
  it("are 16 URL-safe characters, unique across many draws and never sequential", () => {
    const ids = Array.from({ length: 2000 }, () => newReportId());
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{16}$/);
    expect(ids[1]! > ids[0]! && ids[2]! > ids[1]! && ids[3]! > ids[2]! && ids[4]! > ids[3]!).toBe(false);
  });

  it("rejects anything that is not a well-formed id, including path tricks", () => {
    for (const bad of ["", "abc", "1", "../../etc/passwd", "AAAAAAAAAAAAAAA!", "AAAAAAAAAAAAAAAAA", "AAAAAAAA AAAAAAAA"]) {
      expect(isValidReportId(bad), bad).toBe(false);
    }
    expect(isValidReportId(newReportId())).toBe(true);
  });
});
