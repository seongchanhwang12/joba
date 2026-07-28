import type { JobParser, ParsedJobPosting } from "./JobParser";
import type { JobPosting } from "./JobPosting";

const cleanText = (value: string | null | undefined): string =>
  value?.replace(/\s+/g, " ").trim() ?? "";

const firstText = (document: Document, selectors: string[]): string => {
  for (const selector of selectors) {
    const text = cleanText(document.querySelector(selector)?.textContent);
    if (text.length > 0) {
      return text;
    }
  }

  return "";
};

const collectSectionItems = (document: Document, labels: string[]): string[] => {
  const elements = Array.from(document.querySelectorAll("h2, h3, h4, strong, dt"));

  for (const element of elements) {
    const heading = cleanText(element.textContent);
    const hasLabel = labels.some((label) => heading.includes(label));

    if (!hasLabel) {
      continue;
    }

    const container = element.parentElement;
    const items = Array.from(container?.querySelectorAll("li") ?? [])
      .map((item) => cleanText(item.textContent))
      .filter(Boolean);

    if (items.length > 0) {
      return items;
    }

    const nextText = cleanText(element.nextElementSibling?.textContent);
    if (nextText.length > 0) {
      return nextText
        .split(/[ㆍ•\n]/)
        .map((item) => cleanText(item))
        .filter(Boolean);
    }
  }

  return [];
};

const collectFromDescription = (description: string, labels: string[]): string[] => {
  const pattern = labels.map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const match = description.match(new RegExp(`(${pattern})(.*?)(주요업무|자격|요건|우대|혜택|기술스택|마감|$)`, "i"));

  if (!match?.[2]) {
    return [];
  }

  return match[2]
    .split(/[ㆍ•\n]/)
    .map((item) => cleanText(item))
    .filter((item) => item.length > 4)
    .slice(0, 8);
};

const readMainDescription = (document: Document): string => {
  const selectors = [
    "[class*='JobDescription']",
    "[class*='jobDescription']",
    "[class*='description']",
    "main"
  ];

  for (const selector of selectors) {
    const text = cleanText(document.querySelector(selector)?.textContent);
    if (text.length > 80) {
      return text;
    }
  }

  return cleanText(document.body.textContent).slice(0, 4000);
};

export class WantedParser implements JobParser {
  canParse(url: URL): boolean {
    return url.hostname.includes("wanted.co.kr");
  }

  parse(document: Document, url: URL): ParsedJobPosting {
    const title = firstText(document, ["h1", "[class*='JobHeader'] h2"]);
    const company = firstText(document, [
      "[class*='company']",
      "[class*='Company']",
      "h2"
    ]);
    const location = firstText(document, [
      "[class*='location']",
      "[class*='Location']"
    ]);
    const description = readMainDescription(document);

    if (!title || !description) {
      throw new Error("채용공고 제목 또는 본문을 찾지 못했습니다.");
    }

    const posting: JobPosting = {
      title,
      company: company || "회사명 미확인",
      location: location || undefined,
      employmentType: undefined,
      experience: undefined,
      description,
      responsibilities:
        collectSectionItems(document, ["주요업무", "주요 업무", "업무", "Responsibilities"])
          .concat(collectFromDescription(description, ["주요업무", "주요 업무", "업무"]))
          .slice(0, 8),
      requirements:
        collectSectionItems(document, ["자격", "요건", "Requirements"])
          .concat(collectFromDescription(description, ["자격요건", "자격 요건", "요건"]))
          .slice(0, 8),
      preferred: collectSectionItems(document, ["우대", "Preferred"]),
      benefits: collectSectionItems(document, [
        "혜택",
        "복지",
        "복리후생",
        "근무조건",
        "Benefits"
      ]),
      sourceUrl: url.href
    };

    return {
      posting,
      source: "wanted",
      confidence: 0.95
    };
  }
}
