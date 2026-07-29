import {
  ParseJobPostingError,
  parseJobPosting,
  type ParseAttempt,
  type ParseJobMetadata
} from "../../parser/ParserRegistry";
import { toComparisonMarkdown } from "../../markdown/toComparisonMarkdown";
import { Pet, type PetMenuAction } from "../../pet/Pet";
import type { JobPosting } from "../../parser/JobPosting";
import type { ParseLog } from "../storage/parseLogs";
import {
  clearSavedJobPostings,
  getSavedJobPostings,
  saveJobPosting,
  type SavedJobPosting
} from "../storage/savedJobPostings";
import type {
  ExtensionMessage,
  ParseJobResponse
} from "../messaging/messages";
import type { PetStateName } from "../../pet/PetState";

const JOBA_STATE_STORAGE_KEY = "jobaFloatingState";

type FloatingJobaState = {
  enabled: boolean;
  right: number;
  bottom: number;
  bubbleCollapsed: boolean;
};

const DEFAULT_JOBA_STATE: FloatingJobaState = {
  enabled: false,
  right: 24,
  bottom: 24,
  bubbleCollapsed: true
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const normalizeFloatingJobaState = (value: unknown): FloatingJobaState => {
  if (typeof value !== "object" || value === null) {
    return DEFAULT_JOBA_STATE;
  }

  const candidate = value as Partial<FloatingJobaState>;

  return {
    enabled:
      typeof candidate.enabled === "boolean"
        ? candidate.enabled
        : DEFAULT_JOBA_STATE.enabled,
    right: isFiniteNumber(candidate.right)
      ? candidate.right
      : DEFAULT_JOBA_STATE.right,
    bottom: isFiniteNumber(candidate.bottom)
      ? candidate.bottom
      : DEFAULT_JOBA_STATE.bottom,
    bubbleCollapsed:
      typeof candidate.bubbleCollapsed === "boolean"
        ? candidate.bubbleCollapsed
        : DEFAULT_JOBA_STATE.bubbleCollapsed
  };
};

const getFloatingJobaState = (): Promise<FloatingJobaState> =>
  new Promise((resolve, reject) => {
    chrome.storage?.local.get(JOBA_STATE_STORAGE_KEY, (items) => {
      const error = chrome.runtime?.lastError;

      if (error) {
        reject(new Error(error.message ?? "Joba 상태를 불러오지 못했습니다."));
        return;
      }

      resolve(normalizeFloatingJobaState(items[JOBA_STATE_STORAGE_KEY]));
    });
  });

const setFloatingJobaState = (
  patch: Partial<FloatingJobaState>
): Promise<FloatingJobaState> =>
  getFloatingJobaState().then(
    (currentState) =>
      new Promise((resolve, reject) => {
        const nextState = normalizeFloatingJobaState({
          ...currentState,
          ...patch
        });

        chrome.storage?.local.set(
          { [JOBA_STATE_STORAGE_KEY]: nextState },
          () => {
            const error = chrome.runtime?.lastError;

            if (error) {
              reject(
                new Error(error.message ?? "Joba 상태를 저장하지 못했습니다.")
              );
              return;
            }

            resolve(nextState);
          }
        );
      })
  );

const toggleFloatingJobaState = (): Promise<FloatingJobaState> =>
  getFloatingJobaState().then((state) =>
    setFloatingJobaState({ enabled: !state.enabled })
  );

const isExtensionMessage = (message: unknown): message is ExtensionMessage =>
  typeof message === "object" &&
  message !== null &&
  "type" in message &&
  (message.type === "PARSE_JOB" || message.type === "TOGGLE_JOBA");

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

const menuClickableStates = new Set<PetStateName>(["IDLE", "GREETING", "MENU"]);
const PARSE_LOGS_STORAGE_KEY = "jobaParseLogs";
const MAX_PARSE_LOGS = 300;

const getParseLogsForContent = (): Promise<ParseLog[]> =>
  new Promise((resolve, reject) => {
    chrome.storage?.local.get(PARSE_LOGS_STORAGE_KEY, (items) => {
      const error = chrome.runtime?.lastError;

      if (error) {
        reject(new Error(error.message ?? "분석 로그를 불러오지 못했습니다."));
        return;
      }

      const logs = items[PARSE_LOGS_STORAGE_KEY];
      resolve(Array.isArray(logs) ? (logs as ParseLog[]) : []);
    });
  });

const appendParseLogForContent = (log: ParseLog): Promise<ParseLog[]> =>
  new Promise((resolve, reject) => {
    void getParseLogsForContent()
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

const createExtractedLog = (posting: JobPosting | undefined): ParseLog["extracted"] => ({
  title: Boolean(posting?.title),
  company: Boolean(posting?.company && posting.company !== "회사명 미확인"),
  location: Boolean(posting?.location),
  description: Boolean(posting?.description),
  descriptionLength: posting?.description.length ?? 0,
  responsibilities: posting?.responsibilities.length ?? 0,
  requirements: posting?.requirements.length ?? 0,
  preferred: posting?.preferred.length ?? 0,
  benefits: posting?.benefits.length ?? 0
});

const writeParseLog = (
  url: URL,
  payload: {
    posting?: JobPosting;
    metadata?: ParseJobMetadata;
    attempts?: ParseAttempt[];
    error?: string;
  }
): void => {
  const success = Boolean(payload.posting && payload.metadata);

  void appendParseLogForContent({
    at: new Date().toISOString(),
    hostname: url.hostname,
    pathname: url.pathname,
    source: payload.metadata?.source ?? "failed",
    success,
    fallbackUsed: payload.metadata?.fallbackUsed ?? false,
    confidence: payload.metadata?.confidence,
    attempts: payload.metadata?.attempts ?? payload.attempts ?? [],
    extracted: createExtractedLog(payload.posting),
    error: payload.error
  }).catch((error: unknown) => {
    console.warn("[Joba] 분석 로그 저장 실패", error);
  });
};

const parseCurrentPage = (): ParseJobResponse => {
  const url = new URL(window.location.href);

  try {
    const result = parseJobPosting(document, url);

    writeParseLog(url, result);

    return {
      ok: true,
      posting: result.posting,
      metadata: result.metadata
    };
  } catch (error) {
    const attempts =
      error instanceof ParseJobPostingError ? error.attempts : undefined;
    const message =
      error instanceof Error ? error.message : "JD 분석에 실패했습니다.";

    writeParseLog(url, {
      attempts,
      error: message
    });

    return {
      ok: false,
      error: message
    };
  }
};

const floatingStyle = `
  :host {
    all: initial;
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 2147483647;
    width: 320px;
    height: 430px;
    color: #3d3127;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    pointer-events: none;
  }

  * {
    box-sizing: border-box;
  }

  button {
    font: inherit;
  }

  .joba-panel {
    position: relative;
    width: 320px;
    height: 430px;
    pointer-events: none;
  }

  .bubble {
    position: absolute;
    right: 8px;
    bottom: 212px;
    display: block;
    width: max-content;
    max-width: 300px;
    max-height: 330px;
    min-height: 48px;
    padding: 12px 14px;
    border: 1px solid rgba(95, 72, 50, 0.16);
    border-radius: 18px;
    background: rgba(255, 252, 247, 0.94);
    box-shadow: 0 12px 28px rgba(95, 72, 50, 0.12);
    color: #44352b;
    font-size: 15px;
    font-weight: 800;
    line-height: 1.4;
    text-align: left;
    pointer-events: auto;
    transform-origin: 85% 100%;
  }

  .bubble::after {
    position: absolute;
    right: 28px;
    bottom: -8px;
    width: 16px;
    height: 16px;
    border-right: 1px solid rgba(95, 72, 50, 0.16);
    border-bottom: 1px solid rgba(95, 72, 50, 0.16);
    background: rgba(255, 252, 247, 0.94);
    content: "";
    transform: rotate(45deg);
  }

  .bubble-line {
    position: relative;
    z-index: 1;
  }

  .saved-list {
    display: grid;
    position: relative;
    z-index: 1;
    max-height: 230px;
    margin-top: 10px;
    gap: 6px;
    overflow: visible;
  }

  .saved-list:empty {
    display: none;
  }

  .saved-list.is-scrollable {
    padding-right: 4px;
    overflow: auto;
  }

  .saved-job {
    border: 1px solid rgba(95, 72, 50, 0.12);
    border-radius: 8px;
    background: rgba(248, 238, 224, 0.52);
  }

  .saved-job-toggle {
    display: grid;
    width: 100%;
    min-height: 36px;
    padding: 8px 9px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #4a3525;
    cursor: pointer;
    font-weight: 900;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    align-items: center;
    text-align: left;
  }

  .saved-job-toggle:hover,
  .saved-job-toggle:focus-visible {
    background: rgba(79, 111, 100, 0.1);
  }

  .saved-job-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .saved-job-state {
    color: #806b58;
    font-size: 11px;
    font-weight: 800;
  }

  .saved-job-detail {
    display: grid;
    padding: 0 9px 10px;
    gap: 8px;
    color: #594536;
    font-size: 12px;
    font-weight: 750;
    line-height: 1.4;
  }

  .saved-job-detail[hidden] {
    display: none;
  }

  .saved-job-meta {
    color: #806b58;
    overflow-wrap: anywhere;
  }

  .saved-job-section {
    display: grid;
    gap: 3px;
  }

  .saved-job-section-title {
    color: #4a3525;
    font-weight: 950;
  }

  .saved-job-section-list {
    display: grid;
    margin: 0;
    padding-left: 17px;
    gap: 3px;
  }

  .pet-scene {
    position: absolute;
    right: 0;
    bottom: 0;
    display: grid;
    width: 156px;
    height: 156px;
    cursor: grab;
    pointer-events: auto;
    place-items: center;
  }

  .bubble-toggle {
    position: absolute;
    top: -8px;
    right: -4px;
    z-index: 2;
    display: grid;
    min-width: 34px;
    height: 28px;
    padding: 0 8px;
    border: 1px solid rgba(95, 72, 50, 0.16);
    border-radius: 999px;
    background: rgba(255, 252, 247, 0.96);
    box-shadow: 0 8px 18px rgba(65, 45, 27, 0.14);
    color: #4f6f64;
    cursor: pointer;
    font-size: 13px;
    font-weight: 950;
    line-height: 1;
    place-items: center;
    pointer-events: auto;
  }

  .bubble-toggle:hover {
    transform: translateY(-1px);
  }

  .pet-scene:active {
    cursor: grabbing;
  }

  .pet {
    position: relative;
    width: 132px;
    height: 132px;
    border-radius: 48% 48% 42% 42%;
    background: linear-gradient(180deg, #f8c96b 0%, #e6a846 100%);
    box-shadow: inset 0 -12px 0 rgba(127, 78, 27, 0.1), 0 18px 34px rgba(97, 68, 38, 0.18);
    transform-origin: 50% 80%;
    animation: breathe 2.6s ease-in-out infinite;
  }

  .pet.sprite {
    width: 192px;
    height: 208px;
    overflow: hidden;
    border-radius: 0;
    background-color: transparent;
    background: transparent;
    box-shadow: none;
    image-rendering: pixelated;
    animation: none;
    transform: scale(0.72);
    transform-origin: 50% 100%;
  }

  .pet.sprite > * {
    display: none;
  }

  .pet.sprite[data-state] {
    animation: none;
  }

  .pet.sprite .pet-atlas {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    width: 1536px;
    height: 1872px;
    max-width: none;
    max-height: none;
    pointer-events: none;
    transform: translate3d(var(--atlas-x, 0px), var(--atlas-y, 0px), 0);
    will-change: transform;
  }

  .ear {
    position: absolute;
    top: -20px;
    width: 44px;
    height: 52px;
    border-radius: 26px 26px 12px 12px;
    background: #efb455;
  }

  .ear-left {
    left: 16px;
    transform: rotate(-18deg);
  }

  .ear-right {
    right: 16px;
    transform: rotate(18deg);
  }

  .face {
    position: absolute;
    top: 38px;
    left: 21px;
    width: 90px;
    height: 62px;
    border-radius: 34px;
    background: rgba(255, 243, 222, 0.82);
  }

  .eye {
    position: absolute;
    top: 21px;
    width: 11px;
    height: 15px;
    border-radius: 50%;
    background: #4a3525;
  }

  .eye-left {
    left: 25px;
  }

  .eye-right {
    right: 25px;
  }

  .mouth {
    position: absolute;
    bottom: 14px;
    left: 50%;
    width: 26px;
    height: 11px;
    border: 3px solid #4a3525;
    border-top: 0;
    border-radius: 0 0 18px 18px;
    transform: translateX(-50%);
  }

  .arm {
    position: absolute;
    top: 74px;
    width: 32px;
    height: 17px;
    border-radius: 18px;
    background: #d99037;
    transform-origin: 80% 50%;
  }

  .arm-left {
    left: -14px;
    transform: rotate(-18deg);
  }

  .arm-right {
    right: -14px;
    transform: rotate(18deg);
  }

  .tool,
  .sparkle {
    position: absolute;
    pointer-events: none;
    opacity: 0;
  }

  .tool-search {
    right: -10px;
    bottom: 18px;
    width: 30px;
    height: 30px;
    border: 5px solid #6a7f62;
    border-radius: 50%;
  }

  .tool-search::after {
    position: absolute;
    right: -13px;
    bottom: -8px;
    width: 19px;
    height: 6px;
    border-radius: 6px;
    background: #6a7f62;
    content: "";
    transform: rotate(45deg);
  }

  .tool-doc {
    right: -8px;
    bottom: 16px;
    width: 32px;
    height: 40px;
    border-radius: 8px;
    background: #ffffff;
    box-shadow: inset 0 -10px 0 rgba(134, 105, 76, 0.08);
  }

  .sparkle {
    width: 12px;
    height: 12px;
    border-radius: 4px;
    background: #ffffff;
    transform: rotate(45deg);
  }

  .sparkle-one {
    top: 6px;
    left: 2px;
  }

  .sparkle-two {
    right: 4px;
    bottom: 38px;
  }

  .menu {
    display: flex;
    position: relative;
    z-index: 1;
    width: 100%;
    margin-top: 10px;
    gap: 4px;
    flex-direction: column;
    pointer-events: auto;
  }

  .menu[hidden],
  .bubble[hidden],
  .result[hidden],
  .copy-button[hidden] {
    display: none;
  }

  .menu-button,
  .copy-button {
    min-height: 28px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #4f6f64;
    cursor: pointer;
    font-weight: 950;
    transition: transform 160ms ease, opacity 160ms ease;
  }

  .menu-button {
    width: 100%;
    padding: 3px 4px;
    font-size: 14px;
    line-height: 1.25;
    text-align: left;
  }

  .menu-button::before {
    content: "> ";
  }

  .menu-button:hover {
    background: rgba(79, 111, 100, 0.1);
  }

  .copy-button {
    min-height: 32px;
    padding: 0 10px;
    border-radius: 12px;
    background: #715746;
    color: #fffaf2;
    font-size: 12px;
  }

  .menu-button:hover,
  .copy-button:hover {
    transform: translateY(-1px);
  }

  .result {
    position: absolute;
    right: 168px;
    bottom: 0;
    width: min(420px, calc(100vw - 32px));
    max-height: min(420px, calc(100vh - 32px));
    overflow: hidden;
    border: 1px solid rgba(95, 72, 50, 0.16);
    border-radius: 16px;
    background: rgba(255, 252, 247, 0.96);
    box-shadow: 0 16px 40px rgba(65, 45, 27, 0.16);
    pointer-events: auto;
  }

  .result-header {
    display: flex;
    gap: 12px;
    padding: 12px 14px;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(95, 72, 50, 0.12);
    color: #4a3525;
  }

  .result-title-group {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .result-title {
    font-size: 13px;
    font-weight: 950;
  }

  .result-subtitle {
    color: #806b58;
    font-size: 11px;
    font-weight: 800;
  }

  .result-body {
    display: grid;
    max-height: min(348px, calc(100vh - 104px));
    padding: 12px;
    gap: 10px;
    overflow: auto;
    color: #594536;
    font-size: 12px;
    line-height: 1.45;
  }

  .result-meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .result-meta-item,
  .result-section,
  .markdown-preview {
    border: 1px solid rgba(95, 72, 50, 0.12);
    border-radius: 10px;
    background: rgba(248, 238, 224, 0.52);
  }

  .result-meta-item {
    display: grid;
    padding: 8px;
    gap: 2px;
  }

  .result-label {
    color: #806b58;
    font-size: 11px;
    font-weight: 800;
  }

  .result-value {
    color: #4a3525;
    font-weight: 900;
    overflow-wrap: anywhere;
  }

  .result-section {
    padding: 10px;
  }

  .result-section-title {
    margin-bottom: 8px;
    color: #4a3525;
    font-weight: 950;
  }

  .result-list {
    display: grid;
    margin: 0;
    padding-left: 18px;
    gap: 6px;
  }

  .result-list li {
    overflow-wrap: anywhere;
  }

  .result-empty {
    color: #806b58;
  }

  .markdown-preview {
    min-height: 260px;
    margin: 0;
    padding: 12px;
    overflow: auto;
    white-space: pre-wrap;
    color: #594536;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.45;
  }

  @media (max-width: 640px) {
    .result {
      right: 0;
      width: min(360px, calc(100vw - 32px));
    }

    .result-header {
      align-items: flex-start;
      flex-direction: column;
    }

    .result-meta-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .pet[data-state="greeting"] .arm-right {
    animation: wave 620ms ease-in-out infinite;
  }

  .pet[data-state="thinking"] .eye,
  .pet[data-state="analyzing"] .eye {
    animation: blink 1s ease-in-out infinite;
  }

  .pet[data-state="analyzing"] .tool-search {
    opacity: 1;
    animation: inspect 1.2s ease-in-out infinite;
  }

  .pet[data-state="exporting"] .tool-doc {
    opacity: 1;
    animation: deliver 1.1s ease-in-out infinite;
  }

  .pet[data-state="success"] {
    animation: celebrate 700ms ease-in-out infinite;
  }

  .pet[data-state="success"] .sparkle {
    opacity: 1;
    animation: twinkle 900ms ease-in-out infinite;
  }

  .pet[data-state="error"] {
    animation: startled 180ms ease-in-out 4;
  }

  .pet[data-state="error"] .mouth {
    width: 18px;
    height: 18px;
    border: 3px solid #4a3525;
    border-radius: 50%;
  }

  @keyframes breathe {
    0%, 100% { transform: translateY(0) scale(1); }
    50% { transform: translateY(4px) scale(1.02, 0.98); }
  }

  @keyframes wave {
    0%, 100% { transform: rotate(22deg); }
    50% { transform: rotate(-42deg) translateY(-4px); }
  }

  @keyframes blink {
    0%, 82%, 100% { transform: scaleY(1); }
    90% { transform: scaleY(0.12); }
  }

  @keyframes inspect {
    0%, 100% { transform: translate(0, 0) rotate(-8deg); }
    50% { transform: translate(-8px, -8px) rotate(8deg); }
  }

  @keyframes deliver {
    0%, 100% { transform: translateX(0); }
    50% { transform: translateX(10px); }
  }

  @keyframes celebrate {
    0%, 100% { transform: translateY(0) scale(1); }
    50% { transform: translateY(-6px) scale(1.04); }
  }

  @keyframes twinkle {
    0%, 100% { transform: scale(0.7) rotate(45deg); }
    50% { transform: scale(1.2) rotate(45deg); }
  }

  @keyframes startled {
    0%, 100% { transform: translateX(0); }
    50% { transform: translateX(5px); }
  }
`;

const floatingMarkup = `
  <section class="joba-panel" aria-label="Joba floating pet">
    <section class="bubble" id="bubble" aria-live="polite">
      <div class="bubble-line" id="bubbleText"></div>
      <div class="saved-list" id="savedList" aria-label="저장한 채용공고"></div>
      <nav class="menu" id="menu" hidden aria-label="Joba menu"></nav>
    </section>
    <section class="pet-scene" id="petScene" aria-label="Joba">
      <button class="bubble-toggle" id="bubbleToggle" type="button" aria-label="Hide dialogue">×</button>
      <div class="pet" id="pet">
        <div class="sparkle sparkle-one"></div>
        <div class="sparkle sparkle-two"></div>
        <div class="tool tool-search"></div>
        <div class="tool tool-doc"></div>
        <div class="ear ear-left"></div>
        <div class="ear ear-right"></div>
        <div class="face">
          <div class="eye eye-left"></div>
          <div class="eye eye-right"></div>
          <div class="mouth"></div>
        </div>
        <div class="arm arm-left"></div>
        <div class="arm arm-right"></div>
      </div>
    </section>
    <section class="result" id="result" hidden>
      <div class="result-header">
        <div class="result-title-group">
          <span class="result-title" id="resultTitle">결과</span>
          <span class="result-subtitle" id="resultSubtitle">내용 미리보기</span>
        </div>
        <button class="copy-button" id="copyButton" type="button" hidden>Markdown 복사</button>
      </div>
      <div class="result-body" id="resultBody"></div>
    </section>
  </section>
`;

type SpriteConfig = {
  row: number;
  frames: number;
  frameMs: number;
  loop: boolean;
};

const spriteConfigs: Record<string, SpriteConfig> = {
  idle: { row: 0, frames: 8, frameMs: 150, loop: true },
  greeting: { row: 3, frames: 8, frameMs: 90, loop: false },
  menu: { row: 6, frames: 8, frameMs: 150, loop: true },
  thinking: { row: 7, frames: 8, frameMs: 120, loop: true },
  analyzing: { row: 8, frames: 8, frameMs: 130, loop: true },
  success: { row: 4, frames: 8, frameMs: 90, loop: false },
  error: { row: 5, frames: 8, frameMs: 95, loop: false },
  exporting: { row: 8, frames: 8, frameMs: 130, loop: true }
};

const spriteFrame = {
  width: 192,
  height: 208
} as const;

class SpritePlayer {
  private readonly observer: MutationObserver;
  private frame = 0;
  private intervalId: number | undefined;
  private currentState = "";

  constructor(private readonly petRoot: HTMLElement) {
    this.observer = new MutationObserver(() => this.syncState());
    this.observer.observe(this.petRoot, {
      attributes: true,
      attributeFilter: ["data-state"]
    });
    this.syncState();
  }

  destroy(): void {
    this.observer.disconnect();

    if (this.intervalId !== undefined) {
      window.clearInterval(this.intervalId);
    }
  }

  private syncState(): void {
    const state = this.petRoot.dataset.state ?? "idle";

    if (state === this.currentState) {
      return;
    }

    this.currentState = state;
    this.frame = 0;

    if (this.intervalId !== undefined) {
      window.clearInterval(this.intervalId);
    }

    this.render();
    this.intervalId = window.setInterval(() => {
      const config = this.currentConfig();
      if (!config.loop && this.frame >= config.frames - 1) {
        if (this.intervalId !== undefined) {
          window.clearInterval(this.intervalId);
          this.intervalId = undefined;
        }

        return;
      }

      this.frame = (this.frame + 1) % config.frames;
      this.render();
    }, this.currentConfig().frameMs);
  }

  private currentConfig(): SpriteConfig {
    return spriteConfigs[this.currentState] ?? spriteConfigs.idle;
  }

  private render(): void {
    const config = this.currentConfig();
    this.petRoot.style.setProperty("--atlas-x", `${-this.frame * spriteFrame.width}px`);
    this.petRoot.style.setProperty("--atlas-y", `${-config.row * spriteFrame.height}px`);
  }
}

class FloatingJoba {
  private readonly host: HTMLElement;
  private readonly pet: Pet;
  private readonly bubble: HTMLElement;
  private readonly result: HTMLElement;
  private readonly resultTitle: HTMLElement;
  private readonly resultSubtitle: HTMLElement;
  private readonly resultBody: HTMLElement;
  private readonly copyButton: HTMLButtonElement;
  private readonly bubbleToggle: HTMLButtonElement;
  private spritePlayer: SpritePlayer | undefined;
  private readonly savedList: HTMLElement;
  private savedJobs: SavedJobPosting[] = [];
  private readonly expandedSavedJobIds = new Set<string>();
  private isBubbleCollapsed = false;
  private suppressNextPetClick = false;
  private userInteractionVersion = 0;
  private analysisFailureHideTimer: number | undefined;

  constructor(initialState: FloatingJobaState) {
    this.host = document.createElement("joba-floating-pet");
    const shadow = this.host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    const wrapper = document.createElement("div");

    style.textContent = floatingStyle;
    wrapper.innerHTML = floatingMarkup;
    shadow.append(style, wrapper);

    this.bubble = this.requireElement(shadow, "bubble");
    const petRoot = this.requireElement(shadow, "pet");
    this.applySpritesheet(petRoot);

    this.pet = new Pet(
      petRoot,
      this.requireElement(shadow, "bubbleText"),
      this.requireElement(shadow, "menu")
    );
    this.result = this.requireElement(shadow, "result");
    this.resultTitle = this.requireElement(shadow, "resultTitle");
    this.resultSubtitle = this.requireElement(shadow, "resultSubtitle");
    this.resultBody = this.requireElement(shadow, "resultBody");
    this.copyButton = this.requireElement(shadow, "copyButton");
    this.bubbleToggle = this.requireElement(shadow, "bubbleToggle");
    this.savedList = this.requireElement(shadow, "savedList");

    const petScene = this.requireElement(shadow, "petScene");

    this.copyButton.addEventListener("click", () => this.copyMarkdown());
    this.bubbleToggle.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    this.bubbleToggle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.toggleBubble();
    });
    petScene.addEventListener("click", (event) => {
      if (event.target === this.bubbleToggle || this.suppressNextPetClick) {
        return;
      }

      void this.playClickThenOpenMenu();
    });
    this.enableDrag(petScene);
    this.applyPosition(initialState);
    this.applyBubbleState(initialState);
    void this.loadSavedJobs();
  }

  mount(runBoot = false): void {
    document.documentElement.append(this.host);

    if (runBoot) {
      void this.boot();
    } else {
      this.pet.changeState("IDLE");
    }
  }

  unmount(): void {
    this.clearAnalysisFailureHideTimer();
    this.spritePlayer?.destroy();
    this.host.remove();
  }

  applyState(state: FloatingJobaState): void {
    this.applyPosition(state);
    this.applyBubbleState(state);
  }

  private requireElement<T extends HTMLElement>(
    root: ShadowRoot,
    id: string
  ): T {
    const element = root.getElementById(id);

    if (!element) {
      throw new Error(`${id} 요소를 찾지 못했습니다.`);
    }

    return element as T;
  }

  private applySpritesheet(petRoot: HTMLElement): void {
    const getUrl = chrome.runtime?.getURL;

    if (!getUrl) {
      return;
    }

    const atlas = document.createElement("img");
    atlas.className = "pet-atlas";
    atlas.alt = "";
    atlas.draggable = false;
    atlas.src = getUrl("pet/joba-spritesheet.png");

    petRoot.append(atlas);
    petRoot.classList.add("sprite");
    this.spritePlayer = new SpritePlayer(petRoot);
  }

  private async boot(): Promise<void> {
    const bootInteractionVersion = this.userInteractionVersion;

    this.pet.changeState("GREETING");
    this.say("JD 버튼을 누르면 현재 공고를 기억해 둘게.");
    await delay(800);

    if (this.userInteractionVersion !== bootInteractionVersion) {
      return;
    }

    this.pet.changeState("MENU");
    await delay(700);

    if (this.userInteractionVersion !== bootInteractionVersion) {
      return;
    }

    this.collapseBubble();
    this.pet.hideMenu();
    this.pet.changeState("IDLE");
  }

  private async playClickThenOpenMenu(): Promise<void> {
    this.markUserInteraction();

    if (!menuClickableStates.has(this.pet.currentState)) {
      return;
    }

    await this.handleAnalyze();
  }

  private openMenu(): void {
    this.pet.changeState("MENU");
    this.say(
      this.savedJobs.length > 0
        ? `${this.savedJobs.length}개 공고를 기억하고 있어.`
        : "JD 버튼을 누르면 현재 공고를 기억해 둘게."
    );
    this.renderSavedJobs();
    this.pet.showMenu((action) => this.handleMenu(action));
  }

  private toggleBubble(): void {
    this.markUserInteraction();

    if (this.isBubbleCollapsed) {
      this.expandBubble();
      void this.handleAnalyze();
      void setFloatingJobaState({ bubbleCollapsed: false });
      return;
    }

    this.collapseBubble();
    void setFloatingJobaState({ bubbleCollapsed: true });
  }

  private handleMenu(action: PetMenuAction): void {
    this.markUserInteraction();

    if (action === "copyComparison") {
      void this.copyComparisonMarkdown();
      return;
    }

    void this.clearSavedJobs();
  }

  private markUserInteraction(): void {
    this.userInteractionVersion += 1;
    this.clearAnalysisFailureHideTimer();
  }

  private async handleAnalyze(): Promise<void> {
    this.clearAnalysisFailureHideTimer();
    this.pet.hideMenu();
    this.hideResult();
    this.pet.changeState("ANALYZING");
    this.expandBubble();
    this.say("JD를 살펴보고 있어...");

    const posting = await this.parseJob();

    if (!posting) {
      return;
    }

    const result = await saveJobPosting(posting);

    if (!result.ok) {
      this.savedJobs = result.savedJobs;
      this.renderSavedJobs();
      this.pet.changeState("ERROR");
      this.say("공고는 20개까지 저장할 수 있어. 필요 없는 공고를 비워줘.");
      this.pet.showMenu((action) => this.handleMenu(action));
      return;
    }

    this.savedJobs = result.savedJobs;
    this.expandedSavedJobIds.add(result.savedJob.id);
    this.renderSavedJobs();
    this.pet.changeState("SUCCESS");
    this.say(
      result.status === "updated"
        ? `${posting.company} 공고를 최신 내용으로 업데이트했어.`
        : `${posting.company} 공고를 기억해 뒀어.`
    );
    await delay(900);
    this.pet.changeState("MENU");
    this.say(`${this.savedJobs.length}개 공고를 기억하고 있어.`);
    this.pet.showMenu((action) => this.handleMenu(action));
  }

  private async parseJob(): Promise<JobPosting | undefined> {
    const response = parseCurrentPage();

    if (!response.ok) {
      this.pet.changeState("ERROR");
      this.say(response.error);
      this.showAnalysisFailure(response.error);
      return undefined;
    }

    return response.posting;
  }

  private showResult(title: string, subtitle: string, canCopy: boolean): boolean {
    if (this.isBubbleCollapsed) {
      return false;
    }

    this.result.hidden = false;
    this.resultTitle.textContent = title;
    this.resultSubtitle.textContent = subtitle;
    this.resultBody.replaceChildren();
    this.copyButton.hidden = !canCopy;
    return true;
  }

  private showAnalysisFailure(message: string): void {
    if (!this.showResult("분석 실패", "다시 시도해 주세요", false)) {
      return;
    }

    const section = document.createElement("section");
    section.className = "result-section";
    section.textContent = message;
    this.resultBody.append(section);

    this.scheduleAnalysisFailureHide();
  }

  private hideResult(): void {
    this.result.hidden = true;
    this.resultBody.replaceChildren();
    this.copyButton.hidden = true;
  }

  private scheduleAnalysisFailureHide(): void {
    this.clearAnalysisFailureHideTimer();
    this.analysisFailureHideTimer = window.setTimeout(() => {
      this.analysisFailureHideTimer = undefined;
      this.pet.changeState("IDLE");
      this.collapseBubble();
      void setFloatingJobaState({ bubbleCollapsed: true });
    }, 5000);
  }

  private clearAnalysisFailureHideTimer(): void {
    if (this.analysisFailureHideTimer === undefined) {
      return;
    }

    window.clearTimeout(this.analysisFailureHideTimer);
    this.analysisFailureHideTimer = undefined;
  }

  private copyMarkdown(): void {
    void navigator.clipboard
      .writeText(toComparisonMarkdown(this.savedJobs))
      .then(() => {
        this.copyButton.textContent = "복사 완료";
        this.say("AI 정리용 Markdown을 복사했어.");
        window.setTimeout(() => {
          this.copyButton.textContent = "Markdown 복사";
        }, 1400);
      })
      .catch(() => {
        this.say("복사 권한을 확인해줘.");
      });
  }

  private async copyComparisonMarkdown(): Promise<void> {
    if (this.savedJobs.length === 0) {
      this.say("아직 기억해 둔 공고가 없어.");
      this.pet.showMenu((action) => this.handleMenu(action));
      return;
    }

    this.pet.hideMenu();
    if (this.pet.currentState !== "MENU") {
      this.pet.changeState("MENU");
    }
    this.pet.changeState("EXPORTING");
    this.say("비교표와 AI 명령 템플릿을 준비하고 있어.");

    try {
      await navigator.clipboard.writeText(toComparisonMarkdown(this.savedJobs));
      this.pet.changeState("SUCCESS");
      this.say("AI 정리용 Markdown을 복사했어.");
      await delay(900);
      this.pet.changeState("MENU");
      this.pet.showMenu((action) => this.handleMenu(action));
    } catch {
      this.pet.changeState("ERROR");
      this.say("복사 권한을 확인해줘.");
      this.pet.showMenu((action) => this.handleMenu(action));
    }
  }

  private async clearSavedJobs(): Promise<void> {
    this.savedJobs = await clearSavedJobPostings();
    this.expandedSavedJobIds.clear();
    this.renderSavedJobs();
    this.hideResult();
    this.pet.changeState("MENU");
    this.say("기억해 둔 공고를 모두 비웠어.");
    this.pet.showMenu((action) => this.handleMenu(action));
  }

  private async loadSavedJobs(): Promise<void> {
    try {
      this.savedJobs = await getSavedJobPostings();
      this.renderSavedJobs();
    } catch (error) {
      console.warn("[Joba] 저장한 공고 불러오기 실패", error);
    }
  }

  private renderSavedJobs(): void {
    this.savedList.replaceChildren();
    this.savedList.classList.toggle("is-scrollable", this.savedJobs.length >= 6);

    for (const [index, savedJob] of this.savedJobs.entries()) {
      this.savedList.append(this.createSavedJobBlock(savedJob, index));
    }
  }

  private createSavedJobBlock(
    savedJob: SavedJobPosting,
    index: number
  ): HTMLElement {
    const block = document.createElement("article");
    const toggle = document.createElement("button");
    const title = document.createElement("span");
    const state = document.createElement("span");
    const detail = document.createElement("div");
    const isExpanded = this.expandedSavedJobIds.has(savedJob.id);

    block.className = "saved-job";
    toggle.type = "button";
    toggle.className = "saved-job-toggle";
    toggle.setAttribute("aria-expanded", String(isExpanded));
    title.className = "saved-job-title";
    title.textContent = `${index + 1}. ${savedJob.posting.company} · ${savedJob.posting.title}`;
    state.className = "saved-job-state";
    state.textContent = isExpanded ? "접기" : "펼치기";
    detail.className = "saved-job-detail";
    detail.hidden = !isExpanded;

    toggle.append(title, state);
    toggle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      if (this.expandedSavedJobIds.has(savedJob.id)) {
        this.expandedSavedJobIds.delete(savedJob.id);
      } else {
        this.expandedSavedJobIds.add(savedJob.id);
      }

      this.renderSavedJobs();
    });

    detail.append(
      this.createSavedJobMeta(savedJob),
      this.createSavedJobSection("주요 업무", savedJob.posting.responsibilities),
      this.createSavedJobSection("자격 요건", savedJob.posting.requirements),
      this.createSavedJobSection("우대 사항", savedJob.posting.preferred)
    );

    block.append(toggle, detail);
    return block;
  }

  private createSavedJobMeta(savedJob: SavedJobPosting): HTMLElement {
    const meta = document.createElement("div");
    const parts = [
      savedJob.posting.location,
      savedJob.posting.employmentType,
      savedJob.posting.experience
    ].filter(Boolean);

    meta.className = "saved-job-meta";
    meta.textContent =
      parts.length > 0
        ? parts.join(" · ")
        : `원문: ${savedJob.posting.sourceUrl}`;
    return meta;
  }

  private createSavedJobSection(title: string, items: string[]): HTMLElement {
    const section = document.createElement("section");
    const titleElement = document.createElement("div");
    const list = document.createElement("ul");
    const visibleItems = items.length > 0 ? items.slice(0, 3) : ["미확인"];

    section.className = "saved-job-section";
    titleElement.className = "saved-job-section-title";
    titleElement.textContent = title;
    list.className = "saved-job-section-list";

    for (const item of visibleItems) {
      const listItem = document.createElement("li");
      listItem.textContent = item;
      list.append(listItem);
    }

    section.append(titleElement, list);
    return section;
  }

  private say(message: string): void {
    if (this.isBubbleCollapsed) {
      return;
    }

    this.expandBubble();
    this.pet.say(message);
  }

  private expandBubble(): void {
    this.isBubbleCollapsed = false;
    this.bubble.hidden = false;
    this.bubbleToggle.textContent = "×";
    this.bubbleToggle.setAttribute("aria-label", "Hide dialogue");
  }

  private collapseBubble(): void {
    this.isBubbleCollapsed = true;
    this.bubble.hidden = true;
    this.pet.hideMenu();
    this.hideResult();
    this.bubbleToggle.textContent = "JD";
    this.bubbleToggle.setAttribute("aria-label", "현재 공고 저장");
  }

  private applyPosition(state: FloatingJobaState): void {
    this.host.style.right = `${Math.max(8, state.right)}px`;
    this.host.style.bottom = `${Math.max(8, state.bottom)}px`;
  }

  private applyBubbleState(state: FloatingJobaState): void {
    if (state.bubbleCollapsed) {
      this.collapseBubble();
      return;
    }

    this.openMenu();
  }

  private enableDrag(handle: HTMLElement): void {
    let startX = 0;
    let startY = 0;
    let startRight = 24;
    let startBottom = 24;
    let dragging = false;
    let moved = false;

    const move = (event: PointerEvent): void => {
      if (!dragging) {
        return;
      }

      moved = true;
      const nextRight = Math.max(8, startRight - (event.clientX - startX));
      const nextBottom = Math.max(8, startBottom - (event.clientY - startY));
      this.host.style.right = `${nextRight}px`;
      this.host.style.bottom = `${nextBottom}px`;
    };

    const stop = (): void => {
      dragging = false;
      handle.releasePointerCapture?.(Number(handle.dataset.pointerId));
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);

      if (moved) {
        this.suppressNextPetClick = true;
        window.setTimeout(() => {
          this.suppressNextPetClick = false;
        }, 0);
      }

      void setFloatingJobaState({
        right: Number.parseFloat(this.host.style.right || "24"),
        bottom: Number.parseFloat(this.host.style.bottom || "24")
      });
    };

    handle.addEventListener("pointerdown", (event) => {
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      startRight = Number.parseFloat(this.host.style.right || "24");
      startBottom = Number.parseFloat(this.host.style.bottom || "24");
      handle.dataset.pointerId = String(event.pointerId);
      handle.setPointerCapture(event.pointerId);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", stop);
    });
  }
}

let floatingJoba: FloatingJoba | undefined;

const applyFloatingJobaState = (
  state: FloatingJobaState,
  options: { runBootOnMount: boolean }
): void => {
  if (!state.enabled) {
    if (floatingJoba) {
      floatingJoba.unmount();
      floatingJoba = undefined;
    }

    return;
  }

  if (!floatingJoba) {
    floatingJoba = new FloatingJoba(state);
    floatingJoba.mount(options.runBootOnMount);
    return;
  }

  floatingJoba.applyState(state);
};

const toggleFloatingJoba = (): void => {
  void toggleFloatingJobaState();
};

void getFloatingJobaState().then((state) => {
  applyFloatingJobaState(state, { runBootOnMount: false });
});

chrome.storage?.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }

  const change = changes[JOBA_STATE_STORAGE_KEY];

  if (!change) {
    return;
  }

  const oldState = normalizeFloatingJobaState(change.oldValue);
  const nextState = normalizeFloatingJobaState(change.newValue);
  const isFreshlyEnabled = !oldState.enabled && nextState.enabled;

  applyFloatingJobaState(nextState, { runBootOnMount: isFreshlyEnabled });
});

chrome.runtime?.onMessage.addListener(
  (message: unknown, _sender, sendResponse) => {
    if (!isExtensionMessage(message)) {
      return false;
    }

    if (message.type === "TOGGLE_JOBA") {
      toggleFloatingJoba();
      sendResponse({ ok: true });
      return true;
    }

    sendResponse(parseCurrentPage());
    return true;
  }
);
