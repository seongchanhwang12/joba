import type { SavedJobPosting } from "../extension/storage/savedJobPostings";

const escapeTableCell = (value: string | undefined): string =>
  (value?.trim() || "미확인").replace(/\|/g, "\\|").replace(/\n+/g, "<br>");

const summarizeList = (items: string[]): string =>
  items.length > 0 ? items.slice(0, 3).join("<br>") : "미확인";

const listBlock = (items: string[]): string =>
  items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- 미확인";

const comparisonRow = (savedJob: SavedJobPosting): string => {
  const { posting } = savedJob;

  return [
    posting.company,
    posting.title,
    posting.location,
    posting.experience,
    summarizeList(posting.responsibilities),
    summarizeList(posting.requirements),
    summarizeList(posting.preferred)
  ]
    .map(escapeTableCell)
    .join(" | ");
};

export const toComparisonMarkdown = (savedJobs: SavedJobPosting[]): string => {
  const rows = savedJobs.map((savedJob) => `| ${comparisonRow(savedJob)} |`);
  const details = savedJobs.flatMap((savedJob, index) => {
    const { posting } = savedJob;

    return [
      `### ${index + 1}. ${posting.company} - ${posting.title}`,
      "",
      `- URL: ${posting.sourceUrl}`,
      posting.location ? `- 지역: ${posting.location}` : "",
      posting.employmentType ? `- 고용형태: ${posting.employmentType}` : "",
      posting.experience ? `- 경력: ${posting.experience}` : "",
      "",
      "#### 주요 업무",
      listBlock(posting.responsibilities),
      "",
      "#### 자격 요건",
      listBlock(posting.requirements),
      "",
      "#### 우대 사항",
      listBlock(posting.preferred),
      "",
      "#### 혜택 및 복지",
      listBlock(posting.benefits),
      "",
      "#### 공고 본문",
      posting.description
    ].filter((line) => line !== "");
  });

  return [
    "# 채용공고 비교 분석 요청",
    "",
    "아래 채용공고들을 비교해서 다음 관점으로 정리해줘.",
    "",
    "- 우선 검토해야 할 공고 순위",
    "- 각 공고의 핵심 업무",
    "- 요구 역량의 공통점과 차이점",
    "- 경력/기술 스택 기준 난이도",
    "- 지원 전략과 맞춤 이력서 키워드",
    "- 면접에서 강조해야 할 경험",
    "",
    "## 한눈에 비교",
    "",
    "| 회사 | 직무 | 지역 | 경력 | 주요 업무 | 핵심 자격 요건 | 우대 사항 |",
    "|---|---|---|---|---|---|---|",
    rows.length > 0
      ? rows.join("\n")
      : "| 미확인 | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |",
    "",
    "## 공고 상세",
    "",
    details.length > 0 ? details.join("\n") : "저장된 공고가 없습니다."
  ].join("\n");
};
