export class EventBus {
  #subs = new Map();

  on(event, handler) {
    let bucket = this.#subs.get(event);
    if (!bucket) {
      bucket = new Set();
      this.#subs.set(event, bucket);
    }
    bucket.add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    const bucket = this.#subs.get(event);
    if (!bucket) return;
    bucket.delete(handler);
    if (bucket.size === 0) this.#subs.delete(event);
  }

  emit(event, payload) {
    const bucket = this.#subs.get(event);
    if (!bucket) return;
    for (const handler of [...bucket]) handler(payload);
  }
}
