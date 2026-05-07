import { PreviewRenderer } from "./PreviewRenderer.js";
import { delegate, on } from "../utils/dom.js";

const DROP_TARGET = "efb-field-card--drop-target";
const DRAGGING = "efb-field-card--dragging";

export class FormBuilder {
  #state;
  #preview;
  #draggedId = null;

  constructor({ root, bus, state }) {
    this.#state = state;
    this.#preview = new PreviewRenderer({ root, bus, state });
  }

  mount() {
    this.#preview.mount();
    const cards = this.#preview.getCardsContainer();
    if (!cards) return;

    delegate(cards, "dragstart", "[data-field-id]", (event, target) =>
      this.#onDragStart(event, target)
    );
    on(cards, "dragover", (event) => this.#onDragOver(event, cards));
    on(cards, "drop", (event) => this.#onDrop(event, cards));
    on(cards, "dragend", () => this.#cleanup(cards));
  }

  #onDragStart(event, card) {
    // If a drag started on a button/input and the user wasn't holding the
    // handle, kill it — otherwise clicks on Edit/Delete would start a drag.
    if (event.target instanceof Element) {
      const handle = event.target.closest("[data-handle]");
      const interactive = event.target.closest("button, input, select, textarea");
      if (!handle && interactive) {
        event.preventDefault();
        return;
      }
    }

    this.#draggedId = card.dataset.fieldId ?? null;
    card.classList.add(DRAGGING);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", this.#draggedId ?? "");
    }
  }

  #onDragOver(event, cards) {
    if (!this.#draggedId) return;
    const overCard =
      event.target instanceof Element ? event.target.closest("[data-field-id]") : null;
    if (!overCard || overCard.dataset.fieldId === this.#draggedId) return;

    // preventDefault here is what makes drop fire at all.
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";

    cards.querySelectorAll(`.${DROP_TARGET}`).forEach((el) => el.classList.remove(DROP_TARGET));
    overCard.classList.add(DROP_TARGET);
  }

  #onDrop(event, cards) {
    if (!this.#draggedId) return;
    const overCard =
      event.target instanceof Element ? event.target.closest("[data-field-id]") : null;
    if (!overCard || overCard.dataset.fieldId === this.#draggedId) {
      this.#cleanup(cards);
      return;
    }

    event.preventDefault();
    const targetIndex = Number(overCard.dataset.index);
    if (Number.isFinite(targetIndex)) {
      this.#state.reorderField(this.#draggedId, targetIndex);
    }
    this.#cleanup(cards);
  }

  #cleanup(cards) {
    this.#draggedId = null;
    cards.querySelectorAll(`.${DROP_TARGET}`).forEach((el) => el.classList.remove(DROP_TARGET));
    cards.querySelectorAll(`.${DRAGGING}`).forEach((el) => el.classList.remove(DRAGGING));
  }
}
