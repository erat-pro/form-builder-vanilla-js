import { EventBus } from "./EventBus.js";
import { StateManager } from "./StateManager.js";
import { StorageService } from "../services/StorageService.js";
import { CodeGenerator } from "../services/CodeGenerator.js";
import { FieldFactory } from "../factories/FieldFactory.js";
import { Sidebar } from "../components/Sidebar.js";
import { FormBuilder } from "../components/FormBuilder.js";
import { ModalManager } from "../components/ModalManager.js";
import { CodePanel } from "../components/CodePanel.js";
import { toast } from "../constants/events.js";
import { $, createEl, delegate } from "../utils/dom.js";

export class App {
  #bus = new EventBus();
  #storage = new StorageService();
  #factory = new FieldFactory();
  #generator = new CodeGenerator();
  #state;

  constructor() {
    this.#state = new StateManager({
      bus: this.#bus,
      storage: this.#storage,
      factory: this.#factory,
    });
  }

  start() {
    const sidebarRoot = $("[data-efb-sidebar]");
    const builderRoot = $("[data-efb-builder]");
    const codeRoot = $("[data-efb-code]");
    const modalRoot = $("#efb-modal");

    if (!sidebarRoot || !builderRoot || !codeRoot || !modalRoot) {
      throw new Error("App: missing root elements in index.html");
    }

    new Sidebar({ root: sidebarRoot, state: this.#state }).mount();
    new FormBuilder({ root: builderRoot, bus: this.#bus, state: this.#state }).mount();
    new ModalManager({ root: modalRoot, bus: this.#bus, state: this.#state }).mount();
    new CodePanel({ root: codeRoot, bus: this.#bus, generator: this.#generator }).mount();

    this.#wireTabs();
    this.#wireToasts();

    this.#state.bootstrap();
  }

  #wireTabs() {
    const tabs = $(".efb-tabs");
    const shell = $(".efb-app");
    if (!tabs || !shell) return;

    delegate(tabs, "click", "[data-tab]", (_event, target) => {
      const value = target.dataset.tab;
      if (!value) return;
      shell.setAttribute("data-active-tab", value);
      tabs.querySelectorAll("[data-tab]").forEach((tab) => {
        tab.classList.toggle("efb-tabs__tab--active", tab === target);
      });
    });
  }

  #wireToasts() {
    const root = $("#efb-toasts");
    if (!root) return;

    this.#bus.on(toast, (message) => {
      if (!message) return;
      const el = createEl("div", { class: "efb-toast", text: message });
      root.append(el);
      setTimeout(() => el.remove(), 1900);
    });
  }
}
