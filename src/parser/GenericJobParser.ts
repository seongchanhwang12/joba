import type { JobParser, ParsedJobPosting } from "./JobParser";
import type { JobPosting } from "./JobPosting";

type JsonRecord = Record<string, unknown>;

const DEFAULT_COMPANY = "회사명 미확인";
const MIN_DESCRIPTION_LENGTH = 80;

const sectionStopLabels = [
  "주요업무",
  "주요 업무",
  "담당업무",
  "담당 업무",
  "업무내용",
  "업무",
  "자격요건",
  "자격 요건",
  "지원자격",
  "지원 자격",
  "요구사항",
  "자격",
  "요건",
  "우대사항",
  "우대 사항",
  "우대",
  "혜택",
  "복지",
  "복리후생",
  "근무조건",
  "전형절차",
  "채용절차",
  "기술스택",
  "기술 스택",
  "스킬",
  "기술",
  "마감",
  "Responsibilities",
  "Requirements",
  "Qualifications",
  "Preferred",
  "Nice to have",
  "Benefits"
];

const responsibilityLabels = [
  "주요업무",
  "주요 업무",
  "담당업무",
  "담당 업무",
  "업무내용",
  "업무",
  "Responsibilities",
  "What you will do"
];

const requirementLabels = [
  "자격요건",
  "자격 요건",
  "지원자격",
  "지원 자격",
  "요구사항",
  "자격",
  "요건",
  "Requirements",
  "Qualifications",
  "Who you are"
];

const preferredLabels = [
  "우대사항",
  "우대 사항",
  "우대",
  "Preferred",
  "Nice to have",
  "Bonus"
];

const benefitLabels = [
  "혜택",
  "복지",
  "복리후생",
  "근무조건",
  "Benefits",
  "Welfare",
  "Perks"
];

const cleanInline = (value: string | null | undefined): string =>
  value?.replace(/\s+/g, " ").trim() ?? "";

const cleanBlock = (value: string | null | undefined): string =>
  value
    ?.replace(/\r/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim() ?? "";

const stripHtml = (value: string): string => {
  const element = document.createElement("div");
  element.innerHTML = value.replace(
    /<(br|\/(?:p|div|li|ul|ol|section|article|h[1-6]|dt|dd))\b[^>]*>/gi,
    "\n$&"
  );
  return cleanBlock(element.textContent);
};

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown): string => {
  if (typeof value === "string") {
    return cleanInline(value);
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const uniqueItems = (items: string[]): string[] => {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = cleanInline(item);

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

const confidenceFor = (posting: JobPosting, sourceBonus: number): number => {
  const sectionCount =
    Number(posting.responsibilities.length > 0) +
    Number(posting.requirements.length > 0) +
    Number(posting.preferred.length > 0) +
    Number(posting.benefits.length > 0);
  const fieldCount =
    Number(Boolean(posting.title)) +
    Number(posting.company !== DEFAULT_COMPANY) +
    Number(Boolean(posting.location)) +
    Number(posting.description.length >= MIN_DESCRIPTION_LENGTH);

  return Math.min(0.95, sourceBonus + sectionCount * 0.15 + fieldCount * 0.08);
};

const splitItems = (value: string): string[] =>
  value
    .split(/(?:\n|ㆍ|•|·| - |\s{2,}|(?= [가-힣A-Z][^.!?]{2,20}:))/)
    .map((item) => cleanInline(item.replace(/^[-*]\s*/, "")))
    .filter((item) => item.length > 4)
    .slice(0, 8);

const hasCoreSections = (posting: JobPosting): boolean =>
  posting.responsibilities.length > 0 || posting.requirements.length > 0;

const normalizeJsonLdType = (value: unknown): string[] => {
  if (typeof value === "string") {
    return [value.toLowerCase()];
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item.toLowerCase() : ""))
      .filter(Boolean);
  }

  return [];
};

const findJsonLdJobPosting = (value: unknown): JsonRecord | undefined => {
  if (Array.isArray(value)) {
    for (const item of value) {
      const result = findJsonLdJobPosting(item);
      if (result) {
        return result;
      }
    }

    return undefined;
  }

  if (!isRecord(value)) {
    return undefined;
  }

  const types = normalizeJsonLdType(value["@type"]);
  if (types.includes("jobposting")) {
    return value;
  }

  const graph = value["@graph"];
  if (graph) {
    return findJsonLdJobPosting(graph);
  }

  return undefined;
};

const parseJsonLdScript = (script: HTMLScriptElement): JsonRecord | undefined => {
  const source = script.textContent?.trim();

  if (!source) {
    return undefined;
  }

  try {
    return findJsonLdJobPosting(JSON.parse(source));
  } catch {
    return undefined;
  }
};

const readJsonPath = (value: unknown, path: string[]): string => {
  let current = value;

  for (const key of path) {
    if (!isRecord(current)) {
      return "";
    }

    current = current[key];
  }

  return asString(current);
};

const readJsonList = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map(asString).filter(Boolean).slice(0, 8);
};

const readJsonLocation = (posting: JsonRecord): string | undefined => {
  const location = posting.jobLocation;

  if (Array.isArray(location)) {
    return location
      .map((item) => readJsonLocation({ jobLocation: item }))
      .filter(Boolean)
      .join(", ");
  }

  const address =
    readJsonPath(location, ["address", "addressLocality"]) ||
    readJsonPath(location, ["address", "addressRegion"]) ||
    readJsonPath(location, ["address", "streetAddress"]) ||
    readJsonPath(location, ["address"]);

  return address || undefined;
};

const readJsonCompany = (posting: JsonRecord): string =>
  readJsonPath(posting, ["hiringOrganization", "name"]) ||
  readJsonPath(posting, ["organization", "name"]) ||
  DEFAULT_COMPANY;

const collectFromDescription = (
  description: string,
  labels: string[]
): string[] => {
  const labelPattern = labels.map(escapeRegExp).join("|");
  const stopPattern = sectionStopLabels.map(escapeRegExp).join("|");
  const match = description.match(
    new RegExp(`(${labelPattern})(.*?)(?:${stopPattern}|$)`, "i")
  );

  if (!match?.[2]) {
    return [];
  }

  return splitItems(match[2]);
};

const buildFromJsonLd = (
  posting: JsonRecord,
  sourceUrl: string
): ParsedJobPosting | undefined => {
  const title = asString(posting.title);
  const description = stripHtml(asString(posting.description));

  if (!title || description.length < MIN_DESCRIPTION_LENGTH) {
    return undefined;
  }

  const jobPosting: JobPosting = {
    title,
    company: readJsonCompany(posting),
    location: readJsonLocation(posting),
    employmentType: asString(posting.employmentType) || undefined,
    experience: asString(posting.experienceRequirements) || undefined,
    description,
    responsibilities: uniqueItems(
      readJsonList(posting.responsibilities).concat(
        collectFromDescription(description, responsibilityLabels)
      )
    ),
    requirements: uniqueItems(
      readJsonList(posting.qualifications)
        .concat(readJsonList(posting.skills))
        .concat(collectFromDescription(description, requirementLabels))
    ),
    preferred: uniqueItems(
      collectFromDescription(description, preferredLabels)
    ),
    benefits: uniqueItems(
      readJsonList(posting.jobBenefits)
        .concat(readJsonList(posting.benefits))
        .concat(readJsonList(posting.incentiveCompensation))
        .concat(collectFromDescription(description, benefitLabels))
    ),
    sourceUrl
  };

  if (!hasCoreSections(jobPosting)) {
    return undefined;
  }

  return {
    posting: jobPosting,
    source: "generic-jsonld",
    confidence: confidenceFor(jobPosting, 0.35)
  };
};

const firstText = (document: Document, selectors: string[]): string => {
  for (const selector of selectors) {
    const text = cleanInline(document.querySelector(selector)?.textContent);
    if (text) {
      return text;
    }
  }

  return "";
};

const firstMeta = (document: Document, selectors: string[]): string => {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    const text =
      element instanceof HTMLMetaElement ? cleanInline(element.content) : "";

    if (text) {
      return text;
    }
  }

  return "";
};

const removeNoise = (root: Element): void => {
  root
    .querySelectorAll(
      [
        "script",
        "style",
        "noscript",
        "svg",
        "canvas",
        "iframe",
        "nav",
        "footer",
        "header",
        "aside",
        "form",
        "button",
        "[role='navigation']",
        "[role='banner']",
        "[role='contentinfo']",
        "[aria-hidden='true']"
      ].join(",")
    )
    .forEach((element) => element.remove());
};

const textLength = (element: Element): number =>
  cleanInline(element.textContent).length;

const scoreCandidate = (element: Element): number => {
  const text = cleanInline(element.textContent);
  const labelHits = sectionStopLabels.filter((label) =>
    text.toLowerCase().includes(label.toLowerCase())
  ).length;
  const listCount = element.querySelectorAll("li").length;
  const headingCount = element.querySelectorAll("h1,h2,h3,h4,strong,dt").length;

  return text.length + labelHits * 600 + listCount * 80 + headingCount * 60;
};

const selectMainCandidate = (document: Document): Element => {
  const body = document.body.cloneNode(true) as HTMLElement;
  removeNoise(body);

  const candidates = Array.from(
    body.querySelectorAll("main,article,[role='main'],section,div")
  ).filter((element) => textLength(element) >= MIN_DESCRIPTION_LENGTH);

  return candidates.sort((a, b) => scoreCandidate(b) - scoreCandidate(a))[0] ?? body;
};

const collectDomSectionItems = (root: Element, labels: string[]): string[] => {
  const elements = Array.from(root.querySelectorAll("h2,h3,h4,strong,dt"));

  for (const element of elements) {
    const heading = cleanInline(element.textContent);
    const hasLabel = labels.some((label) =>
      heading.toLowerCase().includes(label.toLowerCase())
    );

    if (!hasLabel) {
      continue;
    }

    const container = element.parentElement;
    const items = Array.from(container?.querySelectorAll("li") ?? [])
      .map((item) => cleanInline(item.textContent))
      .filter(Boolean);

    if (items.length > 0) {
      return items.slice(0, 8);
    }

    const nextText = cleanInline(element.nextElementSibling?.textContent);
    if (nextText) {
      return splitItems(nextText);
    }
  }

  return [];
};

const readTitle = (document: Document): string =>
  firstText(document, ["h1", "article h1", "main h1"]) ||
  firstMeta(document, [
    "meta[property='og:title']",
    "meta[name='twitter:title']"
  ]) ||
  cleanInline(document.title.replace(/\s*[-|]\s*.*$/, ""));

const readCompany = (document: Document): string =>
  firstText(document, [
    "[class*='company' i]",
    "[data-testid*='company' i]",
    "[class*='organization' i]",
    "h1 + *",
    "h2"
  ]) ||
  firstMeta(document, ["meta[property='og:site_name']"]) ||
  DEFAULT_COMPANY;

const readLocation = (root: Element): string | undefined => {
  const locationText = firstText(root.ownerDocument, [
    "[class*='location' i]",
    "[data-testid*='location' i]",
    "[class*='address' i]"
  ]);

  return locationText || undefined;
};

const buildFromDom = (document: Document, url: URL): JobPosting | undefined => {
  const candidate = selectMainCandidate(document);
  const title = readTitle(document);
  const description = cleanBlock(candidate.textContent).slice(0, 6000);

  if (!title || description.length < MIN_DESCRIPTION_LENGTH) {
    return undefined;
  }

  const posting: JobPosting = {
    title,
    company: readCompany(document),
    location: readLocation(candidate),
    employmentType: undefined,
    experience: undefined,
    description,
    responsibilities: uniqueItems(
      collectDomSectionItems(candidate, responsibilityLabels).concat(
        collectFromDescription(description, responsibilityLabels)
      )
    ),
    requirements: uniqueItems(
      collectDomSectionItems(candidate, requirementLabels).concat(
        collectFromDescription(description, requirementLabels)
      )
    ),
    preferred: uniqueItems(
      collectDomSectionItems(candidate, preferredLabels).concat(
        collectFromDescription(description, preferredLabels)
      )
    ),
    benefits: uniqueItems(
      collectDomSectionItems(candidate, benefitLabels).concat(
        collectFromDescription(description, benefitLabels)
      )
    ),
    sourceUrl: url.href
  };

  if (!hasCoreSections(posting)) {
    return undefined;
  }

  return posting;
};

export class GenericJobParser implements JobParser {
  canParse(url: URL): boolean {
    return url.protocol === "http:" || url.protocol === "https:";
  }

  parse(document: Document, url: URL): ParsedJobPosting {
    const jsonLdPosting = Array.from(
      document.querySelectorAll<HTMLScriptElement>(
        "script[type='application/ld+json']"
      )
    )
      .map(parseJsonLdScript)
      .find(Boolean);
    const jsonLdResult = jsonLdPosting
      ? buildFromJsonLd(jsonLdPosting, url.href)
      : undefined;

    if (jsonLdResult) {
      return jsonLdResult;
    }

    const domResult = buildFromDom(document, url);

    if (domResult) {
      return {
        posting: domResult,
        source: "generic-dom",
        confidence: confidenceFor(domResult, 0.2)
      };
    }

    throw new Error("채용공고 제목 또는 본문을 찾지 못했습니다.");
  }
}
