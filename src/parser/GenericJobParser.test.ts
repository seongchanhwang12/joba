import { describe, expect, it } from "vitest";
import { ParseJobPostingError, parseJobPosting } from "./ParserRegistry";

describe("GenericJobParser", () => {
  it("extracts JD sections from short Korean labels", () => {
    document.body.innerHTML = `
      <main>
        <h1>Backend Engineer</h1>
        <p class="company">Joba Labs</p>
        <section>
          <h2>업무</h2>
          <ul>
            <li>채용공고 분석 API를 개발합니다.</li>
            <li>브라우저 확장 데이터 흐름을 개선합니다.</li>
          </ul>
        </section>
        <section>
          <h2>요건</h2>
          <ul>
            <li>TypeScript 기반 서비스 개발 경험이 있습니다.</li>
            <li>DOM 구조 분석과 테스트 자동화 경험이 있습니다.</li>
          </ul>
        </section>
        <section>
          <h2>복지 및 혜택</h2>
          <ul>
            <li>원격 근무와 장비 지원을 제공합니다.</li>
          </ul>
        </section>
      </main>
    `;

    const result = parseJobPosting(
      document,
      new URL("https://example.com/jobs/backend-engineer")
    );

    expect(result.metadata.source).toBe("generic-dom");
    expect(result.posting.responsibilities).toEqual([
      "채용공고 분석 API를 개발합니다.",
      "브라우저 확장 데이터 흐름을 개선합니다."
    ]);
    expect(result.posting.requirements).toEqual([
      "TypeScript 기반 서비스 개발 경험이 있습니다.",
      "DOM 구조 분석과 테스트 자동화 경험이 있습니다."
    ]);
    expect(result.posting.preferred).toEqual([]);
    expect(result.posting.benefits).toEqual([
      "원격 근무와 장비 지원을 제공합니다."
    ]);
  });

  it("does not accept a generic parse with no analyzable sections", () => {
    document.body.innerHTML = `
      <main>
        <h1>Frontend Engineer</h1>
        <p class="company">Joba Labs</p>
        <p>
          이 페이지는 채용공고처럼 보이는 긴 설명을 포함하지만
          주요업무나 자격요건으로 분류할 수 있는 섹션은 없습니다.
          Generic parser가 이 결과를 성공으로 처리하면 사용자는
          주요업무와 자격요건을 모두 미확인으로 보게 됩니다.
        </p>
      </main>
    `;

    expect(() =>
      parseJobPosting(document, new URL("https://example.com/jobs/frontend"))
    ).toThrow(ParseJobPostingError);
  });
});
