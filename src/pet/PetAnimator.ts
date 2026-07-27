import type { PetStateName } from "./PetState";

export class PetAnimator {
  constructor(private readonly root: HTMLElement) {}

  apply(state: PetStateName): void {
    this.root.dataset.state = state.toLowerCase();
  }
}
