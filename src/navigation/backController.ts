export type BackKind = "overlay" | "editor" | "secondary" | "internal";
export interface BackLayer { id: symbol; kind: BackKind; order: number; close: () => void; element?: HTMLElement | null }
const priority: Record<BackKind, number> = { overlay: 4, editor: 3, secondary: 2, internal: 1 };

/** Select exactly one action. Mounted DOM order resolves stacked overlays. */
export function resolveBackAction(layers: readonly BackLayer[]): BackLayer | null {
  return layers.reduce<BackLayer | null>((top, layer) => {
    if (!top || priority[layer.kind] > priority[top.kind]) return layer;
    if (priority[layer.kind] < priority[top.kind]) return top;
    if (top.element?.isConnected && layer.element?.isConnected) {
      if (top.element.compareDocumentPosition(layer.element) & 4) return layer;
      return top;
    }
    return layer.order > top.order ? layer : top;
  }, null);
}

export function createBackController() {
  const layers = new Map<symbol, BackLayer>();
  let order = 0;
  let busy = false;
  return {
    register(layer: Omit<BackLayer, "id" | "order">) {
      const id = Symbol("back-layer");
      layers.set(id, { ...layer, id, order: ++order });
      return () => { layers.delete(id); };
    },
    async handle(exit: () => Promise<void>) {
      if (busy) return;
      busy = true;
      try {
        const action = resolveBackAction([...layers.values()]);
        if (action) action.close();
        else await exit();
      } finally {
        // React must commit the closed layer before another event can resolve it.
        setTimeout(() => { busy = false; }, 150);
      }
    },
  };
}

export const appBackController = createBackController();
