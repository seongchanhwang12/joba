import type { JobPosting } from "../parser/JobPosting";

const optionalLine = (label: string, value: string | undefined): string =>
  value ? `- ${label}: ${value}` : "";

const listBlock = (items: string[]): string =>
  items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- 미확인";

export const toMarkdown = (posting: JobPosting): string => {
  const meta = [
    `- 회사: ${posting.company}`,
    optionalLine("지역", posting.location),
    optionalLine("고용형태", posting.employmentType),
    optionalLine("경력", posting.experience),
    `- 원문: ${posting.sourceUrl}`
  ].filter(Boolean);

  return [
    `# ${posting.title}`,
    "",
    "## 기본 정보",
    meta.join("\n"),
    "",
    "## JD 요약 원문",
    posting.description,
    "",
    "## 주요 업무",
    listBlock(posting.responsibilities),
    "",
    "## 자격 요건",
    listBlock(posting.requirements),
    "",
    "## 우대 사항",
    listBlock(posting.preferred),
    "",
    "## 혜택 및 복지",
    listBlock(posting.benefits)
  ].join("\n");
};
