import type { JobPosting } from "./JobPosting";

export type ParseSource = "generic-jsonld" | "generic-dom" | "wanted";

export type ParsedJobPosting = {
  posting: JobPosting;
  source: ParseSource;
  confidence: number;
};

export interface JobParser {
  canParse(url: URL): boolean;
  parse(document: Document, url: URL): ParsedJobPosting;
}
