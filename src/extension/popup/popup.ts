import {
  JOBA_TOGGLE_SHORTCUT,
  setFloatingJobaState,
  showFloatingJobaState
} from "../storage/jobaState";

import "./popup.css";

const toggleButton = document.getElementById("toggleButton");
const toggleLabel = document.getElementById("toggleLabel");
const shortcut = document.getElementById("shortcut");

if (
  !(toggleButton instanceof HTMLButtonElement) ||
  !(toggleLabel instanceof HTMLSpanElement) ||
  !(shortcut instanceof HTMLElement)
) {
  throw new Error("Joba popup 요소를 찾지 못했습니다.");
}

const render = (): void => {
  toggleLabel.textContent = "Joba 숨기기";
  shortcut.textContent = JOBA_TOGGLE_SHORTCUT;
  toggleButton.setAttribute(
    "aria-label",
    `Joba 숨기기, 단축키 ${JOBA_TOGGLE_SHORTCUT}`
  );
};

toggleButton.addEventListener("click", () => {
  toggleButton.disabled = true;

  void setFloatingJobaState({ enabled: false })
    .then(render)
    .finally(() => {
      toggleButton.disabled = false;
    });
});

void showFloatingJobaState().then(render);
