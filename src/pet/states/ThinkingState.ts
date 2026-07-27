import type { PetState, PetStateContext } from "../PetState";

export class ThinkingState implements PetState {
  readonly name = "THINKING";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
