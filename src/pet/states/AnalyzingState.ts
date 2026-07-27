import type { PetState, PetStateContext } from "../PetState";

export class AnalyzingState implements PetState {
  readonly name = "ANALYZING";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
