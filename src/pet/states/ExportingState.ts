import type { PetState, PetStateContext } from "../PetState";

export class ExportingState implements PetState {
  readonly name = "EXPORTING";

  enter(context: PetStateContext): void {
    context.setMood(this.name);
  }
}
