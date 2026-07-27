export type JobPosting = {
  title: string;
  company: string;
  location?: string;
  employmentType?: string;
  experience?: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  preferred: string[];
  sourceUrl: string;
};
