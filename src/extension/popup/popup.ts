import {
  getFloatingJobaState,
  JOBA_TOGGLE_SHORTCUT,
  setFloatingJobaState
} from "../storage/jobaState";
import { getParseLogs } from "../storage/parseLogs";

import "./popup.css";

const toggleButton = document.getElementById("toggleButton");
const toggleLabel = document.getElementById("toggleLabel");
const shortcut = document.getElementById("shortcut");
const shortcutValue = document.getElementById("shortcutValue");
const statusCopy = document.getElementById("statusCopy");
const pageCapability = document.getElementById("pageCapability");
const logCount = document.getElementById("logCount");
const exportLogsButton = document.getElementById("exportLogsButton");
const exportLogsLabel = document.getElementById("exportLogsLabel");

if (
  !(toggleButton instanceof HTMLButtonElement) ||
  !(toggleLabel instanceof HTMLSpanElement) ||
  !(shortcut instanceof HTMLElement) ||
  !(shortcutValue instanceof HTMLElement) ||
  !(statusCopy instanceof HTMLElement) ||
  !(pageCapability instanceof HTMLElement) ||
  !(logCount instanceof HTMLElement) ||
  !(exportLogsButton instanceof HTMLButtonElement) ||
  !(exportLogsLabel instanceof HTMLSpanElement)
) {
  throw new Error("Joba popup 요소를 찾지 못했습니다.");
}

const render = async (): Promise<void> => {
  const [state, logs] = await Promise.all([
    getFloatingJobaState(),
    getParseLogs()
  ]);
  const toggleActionLabel = state.enabled ? "Joba 끄기" : "Joba 켜기";
  const hasLogs = logs.length > 0;

  document.body.dataset.jobaEnabled = String(state.enabled);
  statusCopy.textContent = state.enabled ? "현재 켜져 있음" : "현재 꺼져 있음";
  toggleLabel.textContent = toggleActionLabel;
  shortcut.textContent = JOBA_TOGGLE_SHORTCUT;
  shortcutValue.textContent = JOBA_TOGGLE_SHORTCUT;
  pageCapability.textContent = state.enabled ? "JD 분석 사용 가능" : "Joba 실행 대기";
  logCount.textContent = `${logs.length}개`;
  exportLogsButton.disabled = !hasLogs;
  exportLogsLabel.textContent = hasLogs
    ? "분석 로그 내보내기"
    : "내보낼 로그 없음";
  toggleButton.setAttribute("aria-pressed", String(state.enabled));
  toggleButton.setAttribute(
    "aria-label",
    `${toggleActionLabel}, 단축키 ${JOBA_TOGGLE_SHORTCUT}`
  );
};

const downloadTextFile = (
  filename: string,
  content: string,
  type: string
): void => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

toggleButton.addEventListener("click", () => {
  toggleButton.disabled = true;

  void getFloatingJobaState()
    .then((state) => setFloatingJobaState({ enabled: !state.enabled }))
    .then(render)
    .finally(() => {
      toggleButton.disabled = false;
    });
});

exportLogsButton.addEventListener("click", () => {
  exportLogsButton.disabled = true;

  void getParseLogs()
    .then((logs) => {
      downloadTextFile(
        "joba-parse-logs.json",
        JSON.stringify(logs, null, 2),
        "application/json"
      );
    })
    .finally(() => {
      exportLogsButton.disabled = false;
      void render();
    });
});

void render();
