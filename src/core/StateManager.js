import { stateChanged } from "../constants/events.js";

const empty = () => ({ fields: [], selectedFieldId: null });

export class StateManager {
  #bus;
  #storage;
  #factory;
  #state;

  constructor({ bus, storage, factory }) {
    this.#bus = bus;
    this.#storage = storage;
    this.#factory = factory;
    this.#state = storage.load() ?? empty();
  }

  getState() {
    return structuredClone(this.#state);
  }

  bootstrap() {
    this.#bus.emit(stateChanged, this.getState());
  }

  addField(type) {
    const field = this.#factory.create(type);
    this.#mutate((draft) => {
      draft.fields.push(field);
      // TODO: highlight the freshly added card; selectedFieldId is tracked
      // but no renderer reads it yet.
      draft.selectedFieldId = field.id;
    });
  }

  updateField(id, patch) {
    this.#mutate((draft) => {
      const i = draft.fields.findIndex((f) => f.id === id);
      if (i !== -1) draft.fields[i] = { ...draft.fields[i], ...patch };
    });
  }

  deleteField(id) {
    this.#mutate((draft) => {
      draft.fields = draft.fields.filter((f) => f.id !== id);
      if (draft.selectedFieldId === id) draft.selectedFieldId = null;
    });
  }

  moveField(id, direction) {
    this.#mutate((draft) => {
      const i = draft.fields.findIndex((f) => f.id === id);
      if (i === -1) return;
      const next = direction === "up" ? i - 1 : i + 1;
      if (next < 0 || next >= draft.fields.length) return;
      const [moved] = draft.fields.splice(i, 1);
      draft.fields.splice(next, 0, moved);
    });
  }

  reorderField(id, targetIndex) {
    this.#mutate((draft) => {
      const i = draft.fields.findIndex((f) => f.id === id);
      if (i === -1) return;
      const t = Math.max(0, Math.min(targetIndex, draft.fields.length - 1));
      if (t === i) return;
      const [moved] = draft.fields.splice(i, 1);
      draft.fields.splice(t, 0, moved);
    });
  }

  setRequired(id, required) {
    this.updateField(id, { required: Boolean(required) });
  }

  reset() {
    this.#mutate(() => empty());
  }

  #mutate(producer) {
    const draft = structuredClone(this.#state);
    const result = producer(draft);
    this.#state = result ?? draft;
    this.#storage.save(this.#state);
    this.#bus.emit(stateChanged, this.getState());
  }
}
