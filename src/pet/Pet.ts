import { Bubble } from "./Bubble";
import { PetAnimator } from "./PetAnimator";
import { PetStateMachine } from "./PetStateMachine";
import type { PetStateName } from "./PetState";

export type PetMenuAction = "analyze" | "export";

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

    const analyzeButton = this.createMenuButton("JD 분석", "analyze", onSelect);
    const exportButton = this.createMenuButton("Markdown Export", "export", onSelect);

    this.menuElement.append(analyzeButton, exportButton);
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
