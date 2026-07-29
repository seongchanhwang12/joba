import { describe, expect, it } from "vitest";
import {
  MAX_SAVED_JOB_POSTINGS,
  normalizeSavedJobPostings
} from "./savedJobPostings";

describe("normalizeSavedJobPostings", () => {
  it("keeps valid saved jobs and caps the list at the storage limit", () => {
    const savedJobs = Array.from({ length: MAX_SAVED_JOB_POSTINGS + 1 }, (_, index) => ({
      id: `job-${index}`,
      capturedAt: "2026-07-29T00:00:00.000Z",
      sourceUrl: `https://example.com/jobs/${index}`,
      posting: {
        title: `Engineer ${index}`,
        company: "Joba Labs",
        description: "채용공고 본문",
        responsibilities: ["UI 개선"],
        requirements: ["TypeScript 경험"],
        preferred: [],
        benefits: [],
        sourceUrl: `https://example.com/jobs/${index}`
      }
    }));

    const normalized = normalizeSavedJobPostings([
      ...savedJobs,
      { id: "bad-job" }
    ]);

    expect(normalized).toHaveLength(MAX_SAVED_JOB_POSTINGS);
    expect(normalized[0].posting.title).toBe("Engineer 0");
  });
});
