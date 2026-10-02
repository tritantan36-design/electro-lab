"use client";
import { useEffect, useRef } from "react";
import { appBackController, type BackKind } from "@/src/navigation/backController";

/** Registers a UI action only, never an Android listener. Reuses the visible X/back callback. */
export function useBackLayer(kind: BackKind, close: () => void, enabled = true) {
  const latest = useRef(close);
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    if (!enabled) return;
    return appBackController.register({ kind, close: () => latest.current(), element: element.current });
  }, [kind, enabled]);
  return element;
}
