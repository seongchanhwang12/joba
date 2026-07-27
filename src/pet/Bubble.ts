export class Bubble {
  constructor(private readonly element: HTMLElement) {}

  say(message: string): void {
    this.element.textContent = message;
  }
}
