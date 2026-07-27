import type { JobParser } from "./JobParser";
import type { JobPosting } from "./JobPosting";
import { GenericJobParser } from "./GenericJobParser";
import { WantedParser } from "./WantedParser";

const parsers: JobParser[] = [new GenericJobParser(), new WantedParser()];

export const findParser = (url: URL): JobParser | undefined =>
  parsers.find((parser) => parser.canParse(url));

export const parseJobPosting = (document: Document, url: URL): JobPosting => {
  let lastError: Error | undefined;

  for (const parser of parsers) {
    if (!parser.canParse(url)) {
      continue;
    }

    try {
      return parser.parse(document, url);
    } catch (error) {
      lastError =
        error instanceof Error
          ? error
          : new Error("JD 분석에 실패했습니다.");
    }
  }

  throw lastError ?? new Error("아직 이 채용 사이트는 지원하지 않습니다.");
};
