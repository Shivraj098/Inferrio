import { describe, expect, it } from "vitest";
import { siteUrl } from "./site";

describe("site url", () => {
  it("prefers the configured origin, then Vercel's production host, then localhost, without a trailing slash", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://inferrio.app/" })).toBe("https://inferrio.app");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "inferrio.vercel.app" })).toBe("https://inferrio.vercel.app");
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});
