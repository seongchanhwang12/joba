import type { ParseAttempt, ParseJobMetadata } from "../../parser/ParserRegistry";

export const PARSE_LOGS_STORAGE_KEY = "jobaParseLogs";
export const MAX_PARSE_LOGS = 300;

export type ParseLogSource =
  | ParseJobMetadata["source"]
  | "failed";

export type ParseLog = {
  at: string;
  hostname: string;
  pathname: string;
  source: ParseLogSource;
  success: boolean;
  fallbackUsed: boolean;
  confidence?: number;
  attempts: ParseAttempt[];
  extracted: {
    title: boolean;
    company: boolean;
    location: boolean;
    description: boolean;
    descriptionLength: number;
    responsibilities: number;
    requirements: number;
    preferred: number;
    benefits: number;
  };
  error?: string;
};

const normalizeLogs = (value: unknown): ParseLog[] =>
  Array.isArray(value) ? (value.filter((item) => item) as ParseLog[]) : [];

export const getParseLogs = (): Promise<ParseLog[]> =>
  new Promise((resolve, reject) => {
    chrome.storage?.local.get(PARSE_LOGS_STORAGE_KEY, (items) => {
      const error = chrome.runtime?.lastError;

      if (error) {
        reject(new Error(error.message ?? "분석 로그를 불러오지 못했습니다."));
        return;
      }

      resolve(normalizeLogs(items[PARSE_LOGS_STORAGE_KEY]));
    });
  });

export const appendParseLog = (log: ParseLog): Promise<ParseLog[]> =>
  new Promise((resolve, reject) => {
    void getParseLogs()
      .then((logs) => {
        const nextLogs = logs.concat(log).slice(-MAX_PARSE_LOGS);

        chrome.storage?.local.set(
          { [PARSE_LOGS_STORAGE_KEY]: nextLogs },
          () => {
            const error = chrome.runtime?.lastError;

            if (error) {
              reject(
                new Error(error.message ?? "분석 로그를 저장하지 못했습니다.")
              );
              return;
            }

            resolve(nextLogs);
          }
        );
      })
      .catch(reject);
  });
