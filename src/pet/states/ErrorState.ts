import type { PetState, PetStateContext } from "../PetState";

export class ErrorState implements PetState {
  readonly name = "ERROR";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
