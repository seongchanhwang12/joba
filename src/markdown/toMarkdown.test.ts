import { describe, expect, it } from "vitest";
import { toMarkdown } from "./toMarkdown";
import { toComparisonMarkdown } from "./toComparisonMarkdown";
import type { JobPosting } from "../parser/JobPosting";
import type { SavedJobPosting } from "../extension/storage/savedJobPostings";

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

describe("toComparisonMarkdown", () => {
  it("creates an AI prompt and comparison table for saved job postings", () => {
    const savedJobs: SavedJobPosting[] = [
      {
        id: "job-1",
        capturedAt: "2026-07-29T00:00:00.000Z",
        sourceUrl: "https://example.com/jobs/frontend",
        posting: {
          title: "Frontend Engineer",
          company: "Joba Labs",
          location: "서울",
          experience: "3년 이상",
          description: "채용공고 본문",
          responsibilities: ["UI 개선", "제품 지표 분석"],
          requirements: ["TypeScript 경험"],
          preferred: ["Chrome Extension 경험"],
          benefits: ["원격 근무"],
          sourceUrl: "https://example.com/jobs/frontend"
        }
      }
    ];

    const markdown = toComparisonMarkdown(savedJobs);

    expect(markdown).toContain("# 채용공고 비교 분석 요청");
    expect(markdown).toContain(
      "| Joba Labs | Frontend Engineer | 서울 | 3년 이상 | UI 개선<br>제품 지표 분석 | TypeScript 경험 | Chrome Extension 경험 |"
    );
    expect(markdown).toContain("## 공고 상세");
  });
});
