import { randomBytes } from "node:crypto";

/** 96 random bits as 16 URL-safe characters: not sequential, not guessable. */
export function newReportId(): string {
  return randomBytes(12).toString("base64url");
}

export function isValidReportId(id: string): boolean {
  return /^[A-Za-z0-9_-]{16}$/.test(id);
}
