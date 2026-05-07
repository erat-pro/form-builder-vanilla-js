import { createEl } from "../utils/dom.js";
import { stateChanged, toast } from "../constants/events.js";

export class CodePanel {
  #root;
  #bus;
  #generator;
  #codeEl = null;
  #emptyEl = null;
  #copyBtn = null;
  #current = "";

  constructor({ root, bus, generator }) {
    this.#root = root;
    this.#bus = bus;
    this.#generator = generator;
  }

  mount() {
    this.#renderShell();
    this.#bus.on(stateChanged, (state) => this.#renderState(state));
  }

  #renderShell() {
    this.#copyBtn = createEl("button", {
      type: "button",
      class: "efb-button efb-button--ghost",
      text: "Copy",
      on: { click: () => this.#copy() },
    });
    this.#copyBtn.disabled = true;

    this.#codeEl = createEl("code");
    const pre = createEl("pre", { class: "efb-code__pre" }, [this.#codeEl]);
    pre.style.display = "none";

    this.#emptyEl = createEl("p", {
      class: "efb-code__empty",
      text: "Add a field to generate embed HTML.",
    });

    this.#root.replaceChildren(
      createEl("div", { class: "efb-code__inner" }, [
        createEl("header", { class: "efb-code__header" }, [
          createEl("div", {}, [
            createEl("h2", { class: "efb-code__title", text: "Embed code" }),
            createEl("p", {
              class: "efb-code__hint",
              text: "Paste into any HTML page.",
            }),
          ]),
          this.#copyBtn,
        ]),
        this.#emptyEl,
        pre,
      ])
    );
  }

  #renderState(state) {
    if (!this.#codeEl || !this.#emptyEl || !this.#copyBtn) return;
    this.#current = this.#generator.generate(state.fields);
    const isEmpty = this.#current.length === 0;
    this.#codeEl.parentElement.style.display = isEmpty ? "none" : "";
    this.#emptyEl.style.display = isEmpty ? "" : "none";
    this.#codeEl.textContent = this.#current;
    this.#copyBtn.disabled = isEmpty;
  }

  async #copy() {
    if (!this.#current) return;
    try {
      await navigator.clipboard.writeText(this.#current);
      this.#bus.emit(toast, "copied");
    } catch {
      this.#bus.emit(toast, "copy failed");
    }
  }
}
