import {
  JOBA_TOGGLE_COMMAND,
  toggleFloatingJobaState
} from "../storage/jobaState";

chrome.commands?.onCommand.addListener((command) => {
  if (command !== JOBA_TOGGLE_COMMAND) {
    return;
  }

  void toggleFloatingJobaState();
});
