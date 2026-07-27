import type { JobPosting } from "./JobPosting";

export interface JobParser {
  canParse(url: URL): boolean;
  parse(document: Document, url: URL): JobPosting;
}
