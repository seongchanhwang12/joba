# Joba

Joba는 채용공고 페이지 위에 떠 있는 취업 펫 형태의 Chrome 확장 프로그램입니다. 현재는 Wanted 채용공고를 파싱해 주요 업무와 자격 요건을 보여주고, 공고 내용을 Markdown으로 변환해 복사할 수 있습니다.

## 주요 기능

- `Alt+J` 단축키로 Joba 표시/숨기기
- 확장 팝업 버튼으로 Joba 표시 및 숨기기
- 페이지 우하단에 드래그 가능한 플로팅 펫 UI 표시
- Wanted 채용공고의 제목, 회사, 위치, 본문, 주요 업무, 자격 요건, 우대 사항 파싱
- JD 분석 결과 미리보기
- 채용공고 Markdown export 및 클립보드 복사
- Chrome local storage를 사용한 표시 상태, 위치, 말풍선 접힘 상태 유지

## 기술 스택

- TypeScript
- Vite
- Chrome Extension Manifest V3
- Chrome Extension APIs
  - `chrome.storage.local`
  - `chrome.commands`
  - `chrome.runtime`
- Web Components / Shadow DOM
- DOM Parser 기반 채용공고 파서
- CSS Animation 및 sprite sheet 기반 펫 애니메이션

## 사용법

### 1. 의존성 설치

```bash
npm install
```

### 2. 개발 빌드 실행

```bash
npm run dev
```

`vite build --watch`가 실행되며 변경사항이 `dist/`에 계속 반영됩니다.

### 3. Chrome에 확장 프로그램 로드

1. Chrome에서 `chrome://extensions`를 엽니다.
2. 우측 상단의 개발자 모드를 켭니다.
3. 압축해제된 확장 프로그램을 로드합니다.
4. 프로젝트의 `dist/` 폴더를 선택합니다.

### 4. Joba 사용

1. Wanted 채용공고 페이지로 이동합니다.
2. `Alt+J`를 누르거나 확장 팝업을 열어 Joba를 표시합니다.
3. Joba 캐릭터 또는 `+` 버튼을 눌러 메뉴를 엽니다.
4. `JD 분석`을 선택하면 주요 업무와 자격 요건을 요약해 보여줍니다.
5. `Markdown Export`를 선택하면 Markdown 문서를 생성하고 `Copy` 버튼으로 복사할 수 있습니다.

현재 파서는 `wanted.co.kr` 도메인을 지원합니다. 다른 채용 사이트에서는 "아직 이 채용 사이트는 지원하지 않습니다." 메시지가 표시됩니다.

## 분석 로그

Joba는 Generic parser 개선을 위해 분석 실행 결과를 `chrome.storage.local`에 로컬로 저장합니다. 로그는 최근 300개만 유지하며, popup의 `Export Logs` 버튼으로 `joba-parse-logs.json` 파일을 내려받을 수 있습니다.

로그에는 다음 진단 정보만 저장합니다.

- 분석 시각
- hostname 및 pathname
- 사용된 parser source: `generic-jsonld`, `generic-dom`, `wanted`, `failed`
- fallback 여부
- confidence
- parser 시도 내역
- 추출된 필드 여부 및 섹션 개수
- 실패 메시지

JD 본문 원문과 query string은 저장하지 않습니다.

## 개발 명령

```bash
npm run dev
```

개발용 watch 빌드를 실행합니다.

```bash
npm run build
```

TypeScript 타입 검사를 수행한 뒤 프로덕션 확장 빌드를 생성합니다.

```bash
npm run generate:pet
```

펫 sprite sheet 리소스를 다시 생성합니다.

```bash
npm run preview
```

Vite preview 서버를 실행합니다. 일반 웹 앱 미리보기용 명령이므로 Chrome 확장 기능 검증은 `dist/`를 Chrome에 로드해서 확인하는 편이 정확합니다.

## 프로젝트 구조

```text
.
├── assets/character/              # 캐릭터 디자인 원본 및 참고 이미지
├── docs/                          # 캐릭터 및 sprite sheet 디자인 문서
├── scripts/
│   └── generate-joba-spritesheet.mjs
├── src/
│   ├── assets/pet/                # 확장에 포함되는 펫 이미지와 sprite 리소스
│   ├── extension/
│   │   ├── background/            # MV3 service worker, 단축키 처리
│   │   ├── content/               # 웹페이지에 주입되는 Joba 플로팅 UI
│   │   ├── messaging/             # 확장 내부 메시지 타입
│   │   ├── popup/                 # 확장 팝업 UI
│   │   └── storage/               # Joba 표시 상태 저장 로직
│   ├── markdown/                  # JobPosting -> Markdown 변환
│   ├── parser/                    # 채용공고 파서 인터페이스와 사이트별 파서
│   └── pet/                       # 펫 UI, 상태 머신, 애니메이션, 말풍선
├── popup.html                     # 확장 팝업 엔트리
├── vite.config.ts                 # 확장 빌드 및 manifest 생성 설정
└── tsconfig.json                  # TypeScript 설정
```

## 아키텍처

```mermaid
flowchart TD
  User["사용자"] -->|Alt+J 또는 팝업 클릭| Chrome["Chrome Extension"]

  Chrome --> Background["background service worker"]
  Chrome --> Popup["popup UI"]
  Chrome --> Content["content script"]

  Background -->|toggle-joba command| Storage["chrome.storage.local"]
  Popup -->|show/hide 상태 변경| Storage
  Storage -->|onChanged| Content

  Content --> FloatingPet["FloatingJoba UI<br/>Shadow DOM"]
  FloatingPet --> Pet["Pet<br/>상태 머신/애니메이션/말풍선"]
  FloatingPet --> ParserRegistry["ParserRegistry"]
  ParserRegistry --> WantedParser["WantedParser"]
  WantedParser --> JobPosting["JobPosting"]
  JobPosting --> Markdown["toMarkdown"]

  FloatingPet -->|분석 결과 표시| ResultPanel["Result Panel"]
  Markdown -->|Copy| Clipboard["navigator.clipboard"]
```

## 빌드 동작

Vite는 `background.ts`, `content.ts`, `popup.html`을 각각 엔트리로 빌드합니다. `vite.config.ts`의 커스텀 플러그인이 Chrome Manifest V3 형식의 `manifest.json`을 생성하고, `src/assets`는 `publicDir`로 사용되어 `pet/*` 리소스가 확장 산출물에 포함됩니다.

## 파서 확장 방법

새 채용 사이트를 지원하려면 `src/parser/JobParser.ts` 인터페이스를 구현하는 파서를 추가한 뒤 `src/parser/ParserRegistry.ts`의 `parsers` 배열에 등록하면 됩니다.

파서는 다음 값을 가진 `JobPosting` 객체를 반환해야 합니다.

- `title`
- `company`
- `location`
- `employmentType`
- `experience`
- `description`
- `responsibilities`
- `requirements`
- `preferred`
- `sourceUrl`
