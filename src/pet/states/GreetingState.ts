import type { PetState, PetStateContext } from "../PetState";

export class GreetingState implements PetState {
  readonly name = "GREETING";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
