import { App } from "./core/App.js";

const boot = () => new App().start();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
