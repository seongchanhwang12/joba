# Repository Guidelines

## 프로젝트 구조 및 모듈 구성

Joba는 TypeScript/Vite 기반 Chrome Extension MV3 프로젝트입니다. 소스는 `src/`에 있습니다.

- `src/extension/`: MV3 background, content script, popup, messaging, storage 코드.
- `src/parser/`: `WantedParser`, `GenericJobParser` 등 parser interface와 구현체.
- `src/markdown/`: `JobPosting`을 Markdown으로 변환하는 코드.
- `src/pet/`: floating pet UI, state machine, animation, bubble 코드.
- `src/assets/pet/`: 번들에 포함되는 pet sprite와 metadata.
- `scripts/`: sprite sheet 생성 등 유틸리티.
- `docs/`: 캐릭터 및 sprite sheet 설계 문서.

테스트는 대상 소스 모듈 옆에 `*.test.ts` 형식으로 둡니다.

## 빌드, 테스트, 개발 명령

- `npm install`: 프로젝트 의존성을 설치합니다.
- `npm run dev`: `vite build --watch`를 실행해 extension loading용 `dist/`를 계속 다시 빌드합니다.
- `npm run test`: Vitest를 한 번 실행합니다.
- `npm run build`: `tsc --noEmit` 실행 후 production extension build를 생성합니다.
- `npm run generate:pet`: pet sprite 리소스를 다시 생성합니다.
- `npm run preview`: Vite preview를 시작합니다. Extension 동작은 Chrome에서 `dist/`를 로드해 확인하세요.

## 코딩 스타일 및 네이밍 규칙

TypeScript strict compiler 설정을 사용합니다. Extension 관련 코드는 `src/extension/` 안에 유지하세요. 기존 스타일을 따릅니다: 공백 2칸 들여쓰기, double quotes, semicolons, class와 type은 PascalCase, function과 variable은 camelCase, 파일명은 가능한 한 main export와 맞춥니다.

별도의 lint 또는 format script는 없습니다. `npm run build`를 필수 static check로 사용하세요.

## 테스트 가이드라인

Vitest는 `happy-dom` 환경에서 실행됩니다. 검증 대상 코드 옆에 집중된 `*.test.ts` 파일을 추가하세요. Parser 테스트는 현실적인 DOM 또는 structured-data 변형, fallback 동작, 누락 필드 사례를 다뤄야 합니다. Markdown 테스트는 안정적인 formatting을 검증해야 합니다. 변경 제출 전 `npm run test`를 실행하고, extension entry point나 shared type을 수정했다면 `npm run build`도 실행하세요.

## Commit 및 Pull Request 가이드라인

최근 history는 `feat: add generic job parser`, `fix: improve generic JD section extraction`처럼 짧은 Conventional Commit 스타일 subject를 사용합니다. Commit은 범위를 작게 유지하고 같은 prefix 스타일을 사용하세요.

Pull request에는 간결한 요약, 테스트 결과, 수동 Chrome extension 검증 내용을 포함하세요. 관련 issue가 있으면 연결하세요. UI 또는 pet animation 변경에는 screenshot이나 visual-check note를 포함하세요. Parser 변경에는 대상 site 또는 fixture 형태와 fallback 동작을 언급하세요.

## 보안 및 설정 팁

진단 정보에 채용공고 본문이나 개인 사용자 데이터를 저장하지 마세요. 기존 parse log는 의도적으로 local diagnostic metadata만 `chrome.storage.local`에 보관합니다. `vite.config.ts`의 manifest permission은 좁게 유지하고, 새 web-accessible asset이 정말 필요한지 확인하세요.
