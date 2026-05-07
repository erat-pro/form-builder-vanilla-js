import { debounce } from "../utils/debounce.js";

const KEY = "efb:state:v1";

export class StorageService {
  #save = debounce((state) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn(e);
    }
  }, 250);

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  save(state) {
    this.#save(state);
  }

  clear() {
    localStorage.removeItem(KEY);
  }
}
