import { Bubble } from "./Bubble";
import { PetAnimator } from "./PetAnimator";
import { PetStateMachine } from "./PetStateMachine";
import type { PetStateName } from "./PetState";

export type PetMenuAction = "copyComparison" | "clearSavedJobs";

export class Pet {
  private readonly animator: PetAnimator;
  private readonly bubble: Bubble;
  private readonly machine: PetStateMachine;

  constructor(
    petRoot: HTMLElement,
    bubbleElement: HTMLElement,
    private readonly menuElement: HTMLElement
  ) {
    this.animator = new PetAnimator(petRoot);
    this.bubble = new Bubble(bubbleElement);
    this.machine = new PetStateMachine({
      setMood: (state) => this.animator.apply(state)
    });
  }

  say(message: string): void {
    this.bubble.say(message);
  }

  get currentState(): PetStateName {
    return this.machine.currentState;
  }

  changeState(state: PetStateName): void {
    this.machine.transitionTo(state);
  }

  showMenu(onSelect: (action: PetMenuAction) => void): void {
    this.menuElement.hidden = false;
    this.menuElement.innerHTML = "";

    const copyButton = this.createMenuButton(
      "AI 정리용 MD 복사",
      "copyComparison",
      onSelect
    );
    const clearButton = this.createMenuButton(
      "전체 비우기",
      "clearSavedJobs",
      onSelect
    );

    this.menuElement.append(copyButton, clearButton);
  }

  hideMenu(): void {
    this.menuElement.hidden = true;
    this.menuElement.innerHTML = "";
  }

  private createMenuButton(
    label: string,
    action: PetMenuAction,
    onSelect: (action: PetMenuAction) => void
  ): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-button";
    button.textContent = label;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onSelect(action);
    });
    return button;
  }
}
