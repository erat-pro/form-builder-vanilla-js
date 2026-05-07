import { createEl, delegate } from "../utils/dom.js";
import { getSchema } from "../factories/FieldSchemas.js";
import { escapeHtml } from "../utils/escape.js";
import { stateChanged, editRequest } from "../constants/events.js";

export class PreviewRenderer {
  #root;
  #bus;
  #state;
  #cardsEl = null;
  #previewEl = null;

  constructor({ root, bus, state }) {
    this.#root = root;
    this.#bus = bus;
    this.#state = state;
  }

  mount() {
    this.#renderShell();

    this.#bus.on(stateChanged, (state) => this.#renderState(state));

    delegate(this.#cardsEl, "click", "[data-action]", (_event, target) => {
      const card = target.closest("[data-field-id]");
      if (!card) return;
      const id = card.dataset.fieldId;
      const action = target.dataset.action;
      if (action === "edit") this.#bus.emit(editRequest, id);
      else if (action === "delete") this.#state.deleteField(id);
      else if (action === "up") this.#state.moveField(id, "up");
      else if (action === "down") this.#state.moveField(id, "down");
    });

    delegate(this.#cardsEl, "change", "input.efb-required", (_event, target) => {
      const card = target.closest("[data-field-id]");
      if (!card) return;
      this.#state.setRequired(card.dataset.fieldId, target.checked);
    });
  }

  getCardsContainer() {
    return this.#cardsEl;
  }

  #renderShell() {
    this.#cardsEl = createEl("div", { class: "efb-fields" });
    this.#previewEl = createEl("form", {
      class: "efb-form",
      on: { submit: (e) => e.preventDefault() },
    });

    this.#root.replaceChildren(
      createEl("div", { class: "efb-builder__inner" }, [
        this.#section(
          "Form fields",
          "Click a field type in the sidebar to add. Drag to reorder.",
          this.#cardsEl
        ),
        this.#section("Live preview", "", this.#previewEl),
      ])
    );
  }

  #section(title, hint, body) {
    return createEl("section", { class: "efb-section" }, [
      createEl("header", { class: "efb-section__header" }, [
        createEl("h2", { class: "efb-section__title", text: title }),
        hint ? createEl("span", { class: "efb-section__hint", text: hint }) : null,
      ]),
      createEl("div", { class: "efb-section__body" }, [body]),
    ]);
  }

  #renderState(state) {
    if (!this.#cardsEl || !this.#previewEl) return;

    if (state.fields.length === 0) {
      this.#cardsEl.replaceChildren(this.#emptyCards());
      this.#previewEl.replaceChildren(
        createEl("p", {
          class: "efb-empty__hint",
          text: "Preview shows up here as you add fields.",
        })
      );
      return;
    }

    this.#cardsEl.replaceChildren(
      ...state.fields.map((f, i) => this.#card(f, i, state.fields.length))
    );
    this.#previewEl.replaceChildren(...this.#previewItems(state.fields));
  }

  #emptyCards() {
    return createEl("div", { class: "efb-empty" }, [
      createEl("p", { class: "efb-empty__title", text: "No fields yet" }),
      createEl("p", {
        class: "efb-empty__hint",
        text: "Pick a type from the sidebar.",
      }),
    ]);
  }

  #card(field, index, total) {
    const schema = getSchema(field.type);
    const typeLabel = schema?.label ?? field.type;

    return createEl(
      "article",
      {
        class: "efb-field-card",
        dataset: { fieldId: field.id, index: String(index) },
        draggable: "true",
      },
      [
        createEl("span", {
          class: "efb-field-card__handle",
          dataset: { handle: "" },
          title: "Drag to reorder",
          text: "\u2261",
        }),
        createEl("div", { class: "efb-field-card__main" }, [
          createEl("div", { class: "efb-field-card__label", text: field.label || typeLabel }),
          createEl("div", { class: "efb-field-card__meta" }, [
            createEl("span", { class: "efb-field-card__badge", text: typeLabel }),
            createEl("span", {
              class: "efb-field-card__name",
              text: field.name ? `name="${field.name}"` : "",
            }),
          ]),
        ]),
        createEl("div", { class: "efb-field-card__actions" }, [
          createEl("label", { class: "efb-toggle" }, [
            createEl("input", {
              class: "efb-required",
              type: "checkbox",
              checked: field.required ? true : undefined,
            }),
            createEl("span", { text: "Required" }),
          ]),
          this.#linkBtn("up", "Up", index === 0),
          this.#linkBtn("down", "Down", index === total - 1),
          this.#linkBtn("edit", "Edit"),
          this.#linkBtn("delete", "Delete", false, true),
        ]),
      ]
    );
  }

  #linkBtn(action, label, disabled = false, danger = false) {
    return createEl("button", {
      type: "button",
      class: `efb-link-btn${danger ? " efb-link-btn--danger" : ""}`,
      dataset: { action },
      text: label,
      disabled: disabled || undefined,
    });
  }

  #previewItems(fields) {
    return fields
      .map((field) => {
        const schema = getSchema(field.type);
        if (!schema) return null;

        const isInline = field.type === "checkbox";
        const wrapper = createEl("div", {
          class: `efb-form__field${isInline ? " efb-form__field--inline" : ""}`,
        });

        if (!isInline) {
          wrapper.append(
            createEl("label", { class: "efb-form__label" }, [
              document.createTextNode(field.label || schema.label),
              field.required
                ? createEl("span", { class: "efb-form__required", text: "*" })
                : null,
            ])
          );
        }

        const tmp = document.createElement("div");
        tmp.innerHTML = schema.render({ field, escape: escapeHtml });
        wrapper.append(...tmp.children);

        if (field.helpText) {
          wrapper.append(
            createEl("small", { class: "efb-section__hint", text: field.helpText })
          );
        }

        return wrapper;
      })
      .filter(Boolean);
  }
}
