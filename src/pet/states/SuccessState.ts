import type { PetState, PetStateContext } from "../PetState";

export class SuccessState implements PetState {
  readonly name = "SUCCESS";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
