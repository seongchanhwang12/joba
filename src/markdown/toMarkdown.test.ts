import { describe, expect, it } from "vitest";
import { toMarkdown } from "./toMarkdown";
import type { JobPosting } from "../parser/JobPosting";

describe("toMarkdown", () => {
  it("includes benefits and welfare as a dedicated section", () => {
    const posting: JobPosting = {
      title: "Backend Engineer",
      company: "Joba Labs",
      description: "채용공고 본문",
      responsibilities: ["API를 개발합니다."],
      requirements: ["TypeScript 경험"],
      preferred: ["Chrome Extension 경험"],
      benefits: ["원격 근무", "장비 지원"],
      sourceUrl: "https://example.com/jobs/backend"
    };

    expect(toMarkdown(posting)).toContain(
      ["## 혜택 및 복지", "- 원격 근무", "- 장비 지원"].join("\n")
    );
  });
});
