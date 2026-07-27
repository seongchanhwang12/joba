export type PetStateName =
  | "IDLE"
  | "GREETING"
  | "MENU"
  | "THINKING"
  | "ANALYZING"
  | "SUCCESS"
  | "ERROR"
  | "EXPORTING";

export type PetStateContext = {
  setMood: (state: PetStateName) => void;
};

export interface PetState {
  name: PetStateName;
  enter(context: PetStateContext): void;
}
