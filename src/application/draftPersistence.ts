/** Serial writes with a latest pending value. Pause drops stale queued writes and drains
 * the already-started write before a database restore is allowed to start. */
export class DraftPersistence<T> {
  private tail: Promise<void> = Promise.resolve();
  private pending: { value: T } | null = null;
  private paused = false;
  enqueue(value: T) {
    if (this.paused) return;
    this.pending = { value };
    this.tail = this.tail.then(async () => {
      const next = this.pending;
      this.pending = null;
      if (!next || this.paused) return;
      try { await this.write(next.value); } catch (error) { this.onError(error); }
    });
  }
  constructor(private write: (value: T) => Promise<unknown>, private onError: (error: unknown) => void) {}
  async pause() { this.paused = true; this.pending = null; await this.tail; }
  resume() { this.paused = false; }
  drain() { return this.tail; }
}
