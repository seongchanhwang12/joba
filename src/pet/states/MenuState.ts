import type { PetState, PetStateContext } from "../PetState";

export class MenuState implements PetState {
  readonly name = "MENU";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
