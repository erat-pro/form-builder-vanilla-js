import { createEl, delegate } from "../utils/dom.js";
import { listSchemas } from "../factories/FieldSchemas.js";

export class Sidebar {
  #root;
  #state;

  constructor({ root, state }) {
    this.#root = root;
    this.#state = state;
  }

  mount() {
    this.#render();
    delegate(this.#root, "click", "[data-type]", (_event, target) => {
      const type = target.dataset.type;
      if (type) this.#state.addField(type);
    });
  }

  #render() {
    const items = listSchemas().map((s) =>
      createEl(
        "button",
        {
          type: "button",
          class: "efb-sidebar__item",
          dataset: { type: s.type },
          title: `add ${s.label.toLowerCase()}`,
        },
        [s.label]
      )
    );

    this.#root.replaceChildren(
      createEl("div", { class: "efb-sidebar__inner" }, [
        createEl("h2", { class: "efb-sidebar__heading", text: "Add field" }),
        createEl("div", { class: "efb-sidebar__list" }, items),
        createEl("p", {
          class: "efb-sidebar__hint",
          text: "Click to append. Drag a card to reorder.",
        }),
      ])
    );
  }
}
