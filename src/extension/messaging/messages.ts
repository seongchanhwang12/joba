import type { JobPosting } from "../../parser/JobPosting";
import type { ParseJobMetadata } from "../../parser/ParserRegistry";

export type ParseJobRequest = {
  type: "PARSE_JOB";
};

export type ToggleJobaRequest = {
  type: "TOGGLE_JOBA";
};

export type ParseJobSuccess = {
  ok: true;
  posting: JobPosting;
  metadata: ParseJobMetadata;
};

export type ParseJobFailure = {
  ok: false;
  error: string;
};

export type ExtensionMessage = ParseJobRequest | ToggleJobaRequest;

export type ParseJobResponse = ParseJobSuccess | ParseJobFailure;
