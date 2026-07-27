import type { PetState, PetStateContext } from "../PetState";

export class IdleState implements PetState {
  readonly name = "IDLE";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
