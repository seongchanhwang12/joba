import type { JobParser, ParsedJobPosting, ParseSource } from "./JobParser";
import type { JobPosting } from "./JobPosting";
import { GenericJobParser } from "./GenericJobParser";
import { WantedParser } from "./WantedParser";

const parsers: JobParser[] = [new GenericJobParser(), new WantedParser()];

export const findParser = (url: URL): JobParser | undefined =>
  parsers.find((parser) => parser.canParse(url));

export type ParseAttempt = {
  parser: string;
  ok: boolean;
  source?: ParseSource;
  confidence?: number;
  error?: string;
};

export type ParseJobMetadata = {
  source: ParseSource;
  confidence: number;
  fallbackUsed: boolean;
  attempts: ParseAttempt[];
};

export type ParseJobPostingResult = {
  posting: JobPosting;
  metadata: ParseJobMetadata;
};

export class ParseJobPostingError extends Error {
  constructor(message: string, readonly attempts: ParseAttempt[]) {
    super(message);
    this.name = "ParseJobPostingError";
  }
}

const parserName = (parser: JobParser): string => parser.constructor.name;

export const parseJobPosting = (
  document: Document,
  url: URL
): ParseJobPostingResult => {
  let lastError: Error | undefined;
  const attempts: ParseAttempt[] = [];

  for (const parser of parsers) {
    if (!parser.canParse(url)) {
      continue;
    }

    try {
      const result: ParsedJobPosting = parser.parse(document, url);
      attempts.push({
        parser: parserName(parser),
        ok: true,
        source: result.source,
        confidence: result.confidence
      });

      return {
        posting: result.posting,
        metadata: {
          source: result.source,
          confidence: result.confidence,
          fallbackUsed: attempts.length > 1,
          attempts
        }
      };
    } catch (error) {
      lastError =
        error instanceof Error
          ? error
          : new Error("JD 분석에 실패했습니다.");
      attempts.push({
        parser: parserName(parser),
        ok: false,
        error: lastError.message
      });
    }
  }

  throw new ParseJobPostingError(
    lastError?.message ?? "아직 이 채용 사이트는 지원하지 않습니다.",
    attempts
  );
};
