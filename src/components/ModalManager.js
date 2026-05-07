import { createEl, on } from "../utils/dom.js";
import { getSchema } from "../factories/FieldSchemas.js";
import { editRequest } from "../constants/events.js";

const NAME_RE = /^[A-Za-z][A-Za-z0-9_-]*$/;

const LABELS = {
  label: "Label",
  name: "Name",
  placeholder: "Placeholder",
  helpText: "Help text",
  required: "Required",
  rows: "Rows",
};

export class ModalManager {
  #root;
  #bus;
  #state;
  #modalEl = null;
  #offEsc = null;
  #offBackdrop = null;

  constructor({ root, bus, state }) {
    this.#root = root;
    this.#bus = bus;
    this.#state = state;
  }

  mount() {
    this.#bus.on(editRequest, (id) => {
      const field = this.#state.getState().fields.find((f) => f.id === id);
      if (field) this.#openEditor(field);
    });
  }

  open({ title, body, footer }) {
    if (this.#modalEl) this.close();

    this.#modalEl = createEl("div", { class: "efb-modal", role: "dialog" }, [
      createEl("header", { class: "efb-modal__header" }, [
        createEl("h2", { class: "efb-modal__title", text: title }),
        createEl("button", {
          type: "button",
          class: "efb-modal__close",
          "aria-label": "Close",
          text: "\u00d7",
          on: { click: () => this.close() },
        }),
      ]),
      createEl("div", { class: "efb-modal__body" }, [body]),
      footer ?? null,
    ]);

    this.#root.replaceChildren(this.#modalEl);
    this.#root.dataset.open = "true";
    document.body.style.overflow = "hidden";

    this.#offBackdrop = on(this.#root, "mousedown", (e) => {
      if (e.target === this.#root) this.close();
    });
    this.#offEsc = on(document, "keydown", (e) => {
      if (e.key === "Escape") this.close();
    });

    this.#modalEl.querySelector("input, textarea, select")?.focus();
  }

  close() {
    if (!this.#modalEl) return;
    this.#offBackdrop?.();
    this.#offEsc?.();
    this.#offBackdrop = null;
    this.#offEsc = null;

    this.#root.replaceChildren();
    this.#root.dataset.open = "false";
    document.body.style.overflow = "";
    this.#modalEl = null;
  }

  #openEditor(field) {
    const schema = getSchema(field.type);
    if (!schema) return;

    const draft = structuredClone(field);
    const errors = new Map();

    const formEl = createEl("form", {
      class: "efb-edit-form",
      novalidate: true,
      on: {
        submit: (e) => {
          e.preventDefault();
          if (this.#validate(schema, draft, errors, formEl)) {
            this.#state.updateField(field.id, draft);
            this.close();
          }
        },
      },
    });

    for (const key of schema.editable) {
      const { control, error } = this.#buildControl(key, draft);
      formEl.append(control);
      if (error) errors.set(key, error);
    }

    this.open({
      title: `Edit ${schema.label.toLowerCase()}`,
      body: formEl,
      footer: createEl("footer", { class: "efb-modal__footer" }, [
        createEl("button", {
          type: "button",
          class: "efb-button efb-button--ghost",
          text: "Cancel",
          on: { click: () => this.close() },
        }),
        createEl("button", {
          type: "submit",
          class: "efb-button efb-button--primary",
          text: "Save",
          on: { click: () => formEl.requestSubmit() },
        }),
      ]),
    });
  }

  #buildControl(key, draft) {
    if (key === "required") {
      const id = `efb-edit-${key}`;
      const control = createEl("div", { class: "efb-form-group" }, [
        createEl("label", { class: "efb-toggle", for: id }, [
          createEl("input", {
            id,
            type: "checkbox",
            checked: Boolean(draft[key]) || undefined,
            on: { change: (e) => (draft[key] = e.target.checked) },
          }),
          createEl("span", { text: LABELS[key] }),
        ]),
      ]);
      return { control };
    }

    if (key === "options") return this.#buildOptionsControl(draft);

    const id = `efb-edit-${key}`;
    const isNumber = key === "rows";
    const errorEl = createEl("span", { class: "efb-form-group__error" });

    const input = createEl("input", {
      id,
      class: "efb-input",
      type: isNumber ? "number" : "text",
      value: draft[key] ?? "",
      on: {
        input: (e) => {
          draft[key] = isNumber ? Number(e.target.value) : e.target.value;
          if (errorEl.textContent) {
            errorEl.textContent = "";
            input.classList.remove("efb-input--invalid");
          }
        },
      },
    });

    const hint =
      key === "name"
        ? "Used as the form's name= attribute. Letters, digits, _ or -."
        : null;

    const control = createEl("div", { class: "efb-form-group" }, [
      createEl("label", { class: "efb-form-group__label", for: id, text: LABELS[key] || key }),
      input,
      hint ? createEl("span", { class: "efb-form-group__hint", text: hint }) : null,
      errorEl,
    ]);

    return { control, error: { errorEl, input } };
  }

  #buildOptionsControl(draft) {
    const list = createEl("div", { class: "efb-options" });
    const errorEl = createEl("span", { class: "efb-form-group__error" });

    const renderRows = () => {
      list.replaceChildren(
        ...(draft.options ?? []).map((option, i) =>
          this.#optionRow(option, i, draft, renderRows)
        )
      );
    };

    const addBtn = createEl("button", {
      type: "button",
      class: "efb-button efb-button--ghost efb-options__add",
      text: "+ Add option",
      on: {
        click: () => {
          if (!Array.isArray(draft.options)) draft.options = [];
          const n = draft.options.length + 1;
          draft.options.push({ label: `Option ${n}`, value: `option_${n}` });
          renderRows();
        },
      },
    });

    renderRows();

    const control = createEl("div", { class: "efb-form-group" }, [
      createEl("span", { class: "efb-form-group__label", text: "Options" }),
      list,
      addBtn,
      errorEl,
    ]);

    return { control, error: { errorEl } };
  }

  #optionRow(option, index, draft, rerender) {
    return createEl("div", { class: "efb-options__row" }, [
      createEl("input", {
        class: "efb-input",
        type: "text",
        value: option.label,
        placeholder: "Label",
        on: { input: (e) => (draft.options[index].label = e.target.value) },
      }),
      createEl("input", {
        class: "efb-input",
        type: "text",
        value: option.value,
        placeholder: "Value",
        on: { input: (e) => (draft.options[index].value = e.target.value) },
      }),
      createEl("button", {
        type: "button",
        class: "efb-link-btn efb-link-btn--danger",
        text: "Remove",
        disabled: draft.options.length <= 1 ? true : undefined,
        on: {
          click: () => {
            draft.options.splice(index, 1);
            rerender();
          },
        },
      }),
    ]);
  }

  // TODO: pull out into its own module once we add more rules
  // (min/max for number, regex for custom patterns, etc).
  #validate(schema, draft, errorEls, formEl) {
    const errs = new Map();

    if (schema.editable.includes("label") && !String(draft.label || "").trim()) {
      errs.set("label", "required");
    }

    if (schema.editable.includes("name")) {
      const name = String(draft.name || "").trim();
      if (!name) errs.set("name", "required");
      else if (!NAME_RE.test(name)) errs.set("name", "letters/digits/_/- only");
    }

    if (schema.editable.includes("options")) {
      if (!Array.isArray(draft.options) || draft.options.length === 0) {
        errs.set("options", "need at least one");
      } else if (draft.options.some((o) => !o || !String(o.value || "").trim())) {
        errs.set("options", "every option needs a value");
      }
    }

    formEl.querySelectorAll(".efb-input--invalid").forEach((el) =>
      el.classList.remove("efb-input--invalid")
    );
    for (const [, refs] of errorEls) {
      if (refs?.errorEl) refs.errorEl.textContent = "";
    }

    for (const [key, message] of errs) {
      const refs = errorEls.get(key);
      if (refs?.errorEl) refs.errorEl.textContent = message;
      if (refs?.input) refs.input.classList.add("efb-input--invalid");
    }

    return errs.size === 0;
  }
}
