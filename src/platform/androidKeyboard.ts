import { Capacitor } from "@capacitor/core";

export interface AndroidImeState {
  protocol: 1;
  top: number;
  right: number;
  bottom: number;
  left: number;
  imeBottom: number;
  visible: boolean;
  windowHeight: number;
}
declare global { interface Window { __electroLabInsets?: AndroidImeState } }

export function parseAndroidImeState(value: unknown): AndroidImeState | null {
  if (!value || typeof value !== "object") return null;
  const state = value as AndroidImeState;
  if (state.protocol !== 1 || typeof state.visible !== "boolean") return null;
  for (const key of ["top", "right", "bottom", "left", "imeBottom", "windowHeight"] as const) {
    if (typeof state[key] !== "number" || !Number.isFinite(state[key]) || state[key] < 0) return null;
  }
  return { ...state, imeBottom: state.visible ? state.imeBottom : 0 };
}

/** IME occlusion and safe area remain separate, including when IME covers system bars. */
export function keyboardContentState(state: AndroidImeState, fallbackHeight: number) {
  const height = state.windowHeight || fallbackHeight;
  const ime = state.visible ? Math.min(state.imeBottom, height) : 0;
  return { safeBottom: state.bottom, imeBottom: ime, visibleBottom: Math.max(0, height - ime) };
}

/** Keep only the document tail needed to prevent scroll clamping when IME closes.
 * This is content scroll room, never safe-area or navigation displacement.
 */
export function contentScrollSpace(imeBottom: number, scrollY: number, viewportHeight: number, documentHeight: number, previousSpace: number) {
  const baseHeight = Math.max(viewportHeight, documentHeight - previousSpace);
  return Math.max(imeBottom, scrollY + viewportHeight - baseHeight, 0);
}

/** No scrolling on hide or for an already visible input; oversized text areas align at top. */
export function focusRevealDelta(rect: { top: number; bottom: number }, bounds: { top: number; bottom: number; keyboardVisible: boolean }, gap = 16) {
  if (!bounds.keyboardVisible || bounds.bottom <= bounds.top + gap * 2) return 0;
  if (![rect.top, rect.bottom, bounds.top, bounds.bottom].every(Number.isFinite)) return 0;
  if (rect.bottom - rect.top > bounds.bottom - bounds.top - gap * 2) return rect.top - bounds.top - gap;
  if (rect.bottom > bounds.bottom - gap) return rect.bottom - bounds.bottom + gap;
  if (rect.top < bounds.top + gap) return rect.top - bounds.top - gap;
  return 0;
}

/** Single document-level handler covers all pages, deep editors, dialogs and nested sheets.
 * Native provider owns safe-area CSS; this module never writes safe-area or nav geometry.
 */
export function installAndroidKeyboardHandling(platform = Capacitor.getPlatform()) {
  if (platform !== "android" || typeof window === "undefined") return () => {};
  const root = document.documentElement;
  let state = parseAndroidImeState(window.__electroLabInsets);
  let frame = 0;
  let disposed = false;

  function update() {
    frame = 0;
    if (disposed || !state) return;
    const content = keyboardContentState(state, window.innerHeight);
    const previousSpace = parseFloat(root.style.getPropertyValue("--app-content-scroll-space")) || 0;
    const space = contentScrollSpace(content.imeBottom, window.scrollY, window.innerHeight,
      Math.max(root.scrollHeight, document.body.scrollHeight), previousSpace);
    root.style.setProperty("--app-content-scroll-space", `${space}px`);
    root.dataset.imeVisible = String(state.visible && content.imeBottom > 0);
    root.style.setProperty("--app-ime-bottom", `${content.imeBottom}px`);
    root.style.setProperty("--app-content-viewport-height", `${content.visibleBottom}px`);
    // Force the keyboard-specific sheet frame sizing before measuring actual occlusion.
    document.querySelectorAll<HTMLElement>(".sheet-body").forEach((body) => {
      const occlusion = state!.visible ? Math.max(0, body.getBoundingClientRect().bottom - content.visibleBottom) : 0;
      body.style.setProperty("--sheet-ime-occlusion", `${occlusion}px`);
    });
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !active.matches('input:not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]')) return;
    const body = active.closest<HTMLElement>(".sheet-body");
    const viewport = window.visualViewport;
    // Visual viewport is an additional visibility bound, never a navigation offset.
    const visibleBottom = viewport ? Math.min(content.visibleBottom, viewport.offsetTop + viewport.height) : content.visibleBottom;
    const top = Math.max(state.top, body?.getBoundingClientRect().top ?? 0);
    const delta = focusRevealDelta(active.getBoundingClientRect(), { top, bottom: visibleBottom, keyboardVisible: state.visible });
    if (!delta) return;
    if (body) body.scrollBy({ top: delta, behavior: "instant" });
    else window.scrollBy({ top: delta, behavior: "instant" });
  }
  function schedule() {
    if (disposed) return;
    if (frame) window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(update);
  }
  function receive(event: Event) {
    const next = parseAndroidImeState((event as CustomEvent<unknown>).detail);
    if (!next) return;
    state = next;
    // Apply sizing before RAF measurements, including newly focused short sheets.
    root.dataset.imeVisible = String(next.visible && next.imeBottom > 0);
    schedule();
  }
  window.addEventListener("electroLab:ime", receive);
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  window.visualViewport?.addEventListener("scroll", schedule);
  document.addEventListener("focusin", schedule);
  schedule();
  return () => {
    disposed = true;
    window.cancelAnimationFrame(frame);
    window.removeEventListener("electroLab:ime", receive);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule);
    window.visualViewport?.removeEventListener("resize", schedule);
    window.visualViewport?.removeEventListener("scroll", schedule);
    document.removeEventListener("focusin", schedule);
    delete root.dataset.imeVisible;
    root.style.removeProperty("--app-content-scroll-space");
    root.style.removeProperty("--app-ime-bottom");
    root.style.removeProperty("--app-content-viewport-height");
    document.querySelectorAll<HTMLElement>(".sheet-body").forEach((body) => body.style.removeProperty("--sheet-ime-occlusion"));
  };
}
