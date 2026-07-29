import type { PetState, PetStateContext, PetStateName } from "./PetState";
import { AnalyzingState } from "./states/AnalyzingState";
import { ErrorState } from "./states/ErrorState";
import { ExportingState } from "./states/ExportingState";
import { GreetingState } from "./states/GreetingState";
import { IdleState } from "./states/IdleState";
import { MenuState } from "./states/MenuState";
import { SuccessState } from "./states/SuccessState";
import { ThinkingState } from "./states/ThinkingState";

const createStates = (): Record<PetStateName, PetState> => ({
  IDLE: new IdleState(),
  GREETING: new GreetingState(),
  MENU: new MenuState(),
  THINKING: new ThinkingState(),
  ANALYZING: new AnalyzingState(),
  SUCCESS: new SuccessState(),
  ERROR: new ErrorState(),
  EXPORTING: new ExportingState()
});

const transitions: Record<PetStateName, PetStateName[]> = {
  IDLE: ["GREETING", "MENU", "THINKING", "ANALYZING"],
  GREETING: ["MENU", "ANALYZING", "ERROR"],
  MENU: ["IDLE", "GREETING", "THINKING", "ANALYZING", "EXPORTING"],
  THINKING: ["ANALYZING", "EXPORTING", "SUCCESS", "ERROR", "MENU"],
  ANALYZING: ["SUCCESS", "ERROR", "MENU"],
  SUCCESS: ["MENU", "IDLE"],
  ERROR: ["MENU", "IDLE"],
  EXPORTING: ["SUCCESS", "ERROR", "MENU"]
};

export class PetStateMachine {
  private readonly states = createStates();
  private current: PetStateName = "IDLE";

  constructor(private readonly context: PetStateContext) {
    this.states.IDLE.enter(this.context);
  }

  get currentState(): PetStateName {
    return this.current;
  }

  transitionTo(next: PetStateName): void {
    if (next === this.current) {
      this.states[next].enter(this.context);
      return;
    }

    const allowed = transitions[this.current].includes(next);

    if (!allowed) {
      throw new Error(`${this.current}에서 ${next} 상태로 이동할 수 없습니다.`);
    }

    this.current = next;
    this.states[next].enter(this.context);
  }
}
