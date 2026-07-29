import type { JobPosting } from "../../parser/JobPosting";

export const SAVED_JOB_POSTINGS_STORAGE_KEY = "jobaSavedJobPostings";
export const MAX_SAVED_JOB_POSTINGS = 20;

export type SavedJobPosting = {
  id: string;
  capturedAt: string;
  sourceUrl: string;
  posting: JobPosting;
};

export type SaveJobPostingResult =
  | {
      ok: true;
      status: "added" | "updated";
      savedJobs: SavedJobPosting[];
      savedJob: SavedJobPosting;
    }
  | {
      ok: false;
      reason: "limit";
      savedJobs: SavedJobPosting[];
    };

const isString = (value: unknown): value is string =>
  typeof value === "string";

const normalizeStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter(isString) : [];

const normalizePosting = (value: unknown): JobPosting | undefined => {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }

  const candidate = value as Partial<JobPosting>;

  if (
    !isString(candidate.title) ||
    !isString(candidate.company) ||
    !isString(candidate.description) ||
    !isString(candidate.sourceUrl)
  ) {
    return undefined;
  }

  return {
    title: candidate.title,
    company: candidate.company,
    location: isString(candidate.location) ? candidate.location : undefined,
    employmentType: isString(candidate.employmentType)
      ? candidate.employmentType
      : undefined,
    experience: isString(candidate.experience) ? candidate.experience : undefined,
    description: candidate.description,
    responsibilities: normalizeStringList(candidate.responsibilities),
    requirements: normalizeStringList(candidate.requirements),
    preferred: normalizeStringList(candidate.preferred),
    benefits: normalizeStringList(candidate.benefits),
    sourceUrl: candidate.sourceUrl
  };
};

export const normalizeSavedJobPostings = (value: unknown): SavedJobPosting[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item): SavedJobPosting | undefined => {
      if (typeof item !== "object" || item === null) {
        return undefined;
      }

      const candidate = item as Partial<SavedJobPosting>;
      const posting = normalizePosting(candidate.posting);

      if (!posting || !isString(candidate.sourceUrl)) {
        return undefined;
      }

      return {
        id: isString(candidate.id) ? candidate.id : candidate.sourceUrl,
        capturedAt: isString(candidate.capturedAt)
          ? candidate.capturedAt
          : new Date().toISOString(),
        sourceUrl: candidate.sourceUrl,
        posting
      };
    })
    .filter((item): item is SavedJobPosting => Boolean(item))
    .slice(0, MAX_SAVED_JOB_POSTINGS);
};

export const getSavedJobPostings = (): Promise<SavedJobPosting[]> =>
  new Promise((resolve, reject) => {
    chrome.storage?.local.get(SAVED_JOB_POSTINGS_STORAGE_KEY, (items) => {
      const error = chrome.runtime?.lastError;

      if (error) {
        reject(new Error(error.message ?? "저장한 공고를 불러오지 못했습니다."));
        return;
      }

      resolve(normalizeSavedJobPostings(items[SAVED_JOB_POSTINGS_STORAGE_KEY]));
    });
  });

export const setSavedJobPostings = (
  savedJobs: SavedJobPosting[]
): Promise<SavedJobPosting[]> =>
  new Promise((resolve, reject) => {
    const normalized = normalizeSavedJobPostings(savedJobs);

    chrome.storage?.local.set(
      { [SAVED_JOB_POSTINGS_STORAGE_KEY]: normalized },
      () => {
        const error = chrome.runtime?.lastError;

        if (error) {
          reject(new Error(error.message ?? "저장한 공고를 저장하지 못했습니다."));
          return;
        }

        resolve(normalized);
      }
    );
  });

export const clearSavedJobPostings = (): Promise<SavedJobPosting[]> =>
  setSavedJobPostings([]);

export const saveJobPosting = async (
  posting: JobPosting
): Promise<SaveJobPostingResult> => {
  const savedJobs = await getSavedJobPostings();
  const now = new Date().toISOString();
  const existingIndex = savedJobs.findIndex(
    (savedJob) => savedJob.sourceUrl === posting.sourceUrl
  );

  if (existingIndex >= 0) {
    const existing = savedJobs[existingIndex];
    const savedJob: SavedJobPosting = {
      ...existing,
      capturedAt: now,
      posting,
      sourceUrl: posting.sourceUrl
    };
    const nextJobs = savedJobs.slice();
    nextJobs[existingIndex] = savedJob;

    return {
      ok: true,
      status: "updated",
      savedJob,
      savedJobs: await setSavedJobPostings(nextJobs)
    };
  }

  if (savedJobs.length >= MAX_SAVED_JOB_POSTINGS) {
    return {
      ok: false,
      reason: "limit",
      savedJobs
    };
  }

  const savedJob: SavedJobPosting = {
    id: crypto.randomUUID(),
    capturedAt: now,
    sourceUrl: posting.sourceUrl,
    posting
  };

  return {
    ok: true,
    status: "added",
    savedJob,
    savedJobs: await setSavedJobPostings(savedJobs.concat(savedJob))
  };
};
