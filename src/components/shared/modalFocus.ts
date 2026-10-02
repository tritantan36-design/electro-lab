import { resolveBackAction } from "@/src/navigation/backController";

interface FocusLayer { root: HTMLElement; close: () => void; trigger: HTMLElement | null; initial?: HTMLElement | null; order: number }
const layers: FocusLayer[] = [];
let order = 0;
const selector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';
function top() {
  const action = resolveBackAction(layers.map((layer) => ({ id: Symbol(), kind: "overlay", order: layer.order, element: layer.root, close: layer.close })));
  return layers.find((layer) => layer.root === action?.element);
}
function controls(layer: FocusLayer) {
  return Array.from(layer.root.querySelectorAll<HTMLElement>(selector)).filter((element) =>
    !element.classList.contains("sheet-scrim") && element.tabIndex >= 0 &&
    !element.closest('[hidden], [inert], [aria-hidden="true"]') && element.getClientRects().length > 0,
  );
}
function focus(element: HTMLElement | null | undefined) { element?.focus({ preventScroll: true }); }
function enter(layer: FocusLayer) {
  const available = controls(layer);
  const explicit = layer.initial;
  if (explicit && layer.root.contains(explicit) && explicit.getClientRects().length && !explicit.matches(":disabled") && !explicit.closest("[hidden], [inert]")) {
    focus(explicit);
    if (document.activeElement === explicit) return;
  }
  focus(available.find((element) => element.closest(".sheet-body")) ?? available[0] ?? layer.root.querySelector<HTMLElement>(".bottom-sheet"));
}
function keydown(event: KeyboardEvent) {
  const layer = top();
  if (!layer || event.defaultPrevented || event.isComposing) return;
  if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); layer.close(); return; }
  if (event.key !== "Tab") return;
  const available = controls(layer);
  const active = document.activeElement;
  if (!available.length) { event.preventDefault(); enter(layer); return; }
  const index = available.findIndex((element) => element === active);
  if (index < 0 || (event.shiftKey && index === 0) || (!event.shiftKey && index === available.length - 1)) {
    event.preventDefault(); focus(event.shiftKey ? available[available.length - 1] : available[0]);
  }
}
function contain(event: FocusEvent) {
  const layer = top();
  if (layer && event.target instanceof Node && !layer.root.contains(event.target)) enter(layer);
}
function fallback() {
  const target = document.querySelector<HTMLElement>("main, [role=main]") ?? document.getElementById("root") ?? document.body;
  const previous = target.getAttribute("tabindex");
  target.setAttribute("tabindex", "-1"); focus(target);
  // Chromium drops focus when tabindex is removed from a non-focusable element.
  target.addEventListener("blur", () => {
    if (previous === null) target.removeAttribute("tabindex"); else target.setAttribute("tabindex", previous);
  }, { once: true });
}
/** DOM order shares Back's overlay ordering; this registry only owns keyboard/focus. */
export function registerModalFocus(root: HTMLElement, close: () => void, initial?: HTMLElement | null) {
  const layer: FocusLayer = { root, close, initial, order: ++order, trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null };
  layers.push(layer);
  if (layers.length === 1) { document.addEventListener("keydown", keydown); document.addEventListener("focusin", contain); }
  if (top() === layer) enter(layer);
  return () => {
    const wasTop = top() === layer;
    const index = layers.indexOf(layer); if (index < 0) return;
    layers.splice(index, 1);
    if (!layers.length) { document.removeEventListener("keydown", keydown); document.removeEventListener("focusin", contain); }
    if (!wasTop) return;
    const parent = top();
    if (layer.trigger?.isConnected && (!parent || parent.root.contains(layer.trigger))) {
      focus(layer.trigger);
      if (document.activeElement === layer.trigger) return;
    }
    if (parent) enter(parent);
    else fallback();
  };
}
