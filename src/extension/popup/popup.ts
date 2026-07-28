import {
  JOBA_TOGGLE_SHORTCUT,
  setFloatingJobaState,
  showFloatingJobaState
} from "../storage/jobaState";
import { getParseLogs } from "../storage/parseLogs";

import "./popup.css";

const toggleButton = document.getElementById("toggleButton");
const toggleLabel = document.getElementById("toggleLabel");
const shortcut = document.getElementById("shortcut");
const logCount = document.getElementById("logCount");
const exportLogsButton = document.getElementById("exportLogsButton");

if (
  !(toggleButton instanceof HTMLButtonElement) ||
  !(toggleLabel instanceof HTMLSpanElement) ||
  !(shortcut instanceof HTMLElement) ||
  !(logCount instanceof HTMLElement) ||
  !(exportLogsButton instanceof HTMLButtonElement)
) {
  throw new Error("Joba popup 요소를 찾지 못했습니다.");
}

const render = async (): Promise<void> => {
  const logs = await getParseLogs();

  toggleLabel.textContent = "Joba 숨기기";
  shortcut.textContent = JOBA_TOGGLE_SHORTCUT;
  logCount.textContent = String(logs.length);
  exportLogsButton.disabled = logs.length === 0;
  toggleButton.setAttribute(
    "aria-label",
    `Joba 숨기기, 단축키 ${JOBA_TOGGLE_SHORTCUT}`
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

  void setFloatingJobaState({ enabled: false })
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

void showFloatingJobaState().then(render);
