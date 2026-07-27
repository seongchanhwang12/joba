export const JOBA_STATE_STORAGE_KEY = "jobaFloatingState";
export const JOBA_TOGGLE_COMMAND = "toggle-joba";
export const JOBA_TOGGLE_SHORTCUT = "Alt+J";

export type FloatingJobaState = {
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

export const normalizeFloatingJobaState = (
  value: unknown
): FloatingJobaState => {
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

export const getFloatingJobaState = (): Promise<FloatingJobaState> =>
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

export const setFloatingJobaState = (
  patch: Partial<FloatingJobaState>
): Promise<FloatingJobaState> =>
  new Promise((resolve, reject) => {
    void getFloatingJobaState()
      .then((currentState) => {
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
      .catch(reject);
  });

export const toggleFloatingJobaState = (): Promise<FloatingJobaState> =>
  getFloatingJobaState().then((state) =>
    setFloatingJobaState({ enabled: !state.enabled })
  );

export const showFloatingJobaState = (): Promise<FloatingJobaState> =>
  setFloatingJobaState({ enabled: true });
