declare const chrome: {
  action?: {
    onClicked: {
      addListener(callback: (tab: { id?: number }) => void): void;
    };
  };
  commands?: {
    onCommand: {
      addListener(callback: (command: string) => void): void;
    };
  };
  storage?: {
    local: {
      get(
        keys: string | string[] | Record<string, unknown> | null,
        callback: (items: Record<string, unknown>) => void
      ): void;
      set(items: Record<string, unknown>, callback?: () => void): void;
    };
    onChanged: {
      addListener(
        callback: (
          changes: Record<
            string,
            {
              oldValue?: unknown;
              newValue?: unknown;
            }
          >,
          areaName: string
        ) => void
      ): void;
    };
  };
  tabs?: {
    query(
      queryInfo: { active: boolean; currentWindow: boolean },
      callback: (tabs: Array<{ id?: number }>) => void
    ): void;
    sendMessage(
      tabId: number,
      message: unknown,
      callback: (response: unknown) => void
    ): void;
  };
  runtime?: {
    getURL?(path: string): string;
    onMessage: {
      addListener(
        callback: (
          message: unknown,
          sender: unknown,
          sendResponse: (response: unknown) => void
        ) => boolean | void
      ): void;
    };
    lastError?: { message?: string };
  };
};
