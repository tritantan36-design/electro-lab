"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type KeyboardEvent } from "react";

export interface SortBox { id: string; top: number; height: number }
export const SORT_ACTIVATION_DISTANCE = 5;

/** Static slot centres plus a small dead band prevent swaps oscillating at boundaries. */
export function sortTarget(boxes: SortBox[], from: number, previous: number, delta: number): number {
  const centre = boxes[from].top + boxes[from].height / 2 + delta;
  let target = previous;
  while (target < boxes.length - 1) {
    const boundary = boxes[target < from ? target : target + 1];
    if (centre <= boundary.top + boundary.height / 2 + 4) break;
    target++;
  }
  while (target > 0) {
    const boundary = boxes[target > from ? target : target - 1];
    if (centre >= boundary.top + boundary.height / 2 - 4) break;
    target--;
  }
  return target;
}

/** Variable-height cards retain their own height; only their slot positions change. */
export function sortOffsets(boxes: SortBox[], from: number, to: number): Record<string, number> {
  if (!boxes.length) return {};
  const ordered = [...boxes];
  const [moved] = ordered.splice(from, 1);
  ordered.splice(to, 0, moved);
  const gap = boxes.length > 1 ? boxes[1].top - boxes[0].top - boxes[0].height : 0;
  let top = boxes[0].top;
  const offsets: Record<string, number> = {};
  for (const box of ordered) {
    offsets[box.id] = top - box.top;
    top += box.height + gap;
  }
  return offsets;
}

export function edgeScrollVelocity(y: number, top: number, bottom: number): number {
  const edge = Math.min(48, (bottom - top) / 3);
  if (edge <= 0) return 0;
  if (y < top + edge) return -Math.min(1, Math.max(0, (top + edge - y) / edge)) * 420;
  if (y > bottom - edge) return Math.min(1, Math.max(0, (y - bottom + edge) / edge)) * 420;
  return 0;
}

interface Session {
  id: string; pointerId: number; startX: number; startY: number; x: number; y: number;
  scrollStart: number; scroll: HTMLElement; boxes: SortBox[]; from: number; to: number;
  active: boolean; previousTime: number;
}

export function useTemplatePointerSort(onReorder: (id: string, targetId: string) => void) {
  const listRef = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const frame = useRef<number | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visual, setVisual] = useState<{ id: string | null; active: boolean; offsets: Record<string, number> }>({ id: null, active: false, offsets: {} });
  const [keyboardId, setKeyboardId] = useState<string | null>(null);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    session.current = null;
  }, []);

  function paint(current: Session) {
    const delta = current.y - current.startY + current.scroll.scrollTop - current.scrollStart;
    current.to = sortTarget(current.boxes, current.from, current.to, delta);
    const offsets = sortOffsets(current.boxes, current.from, current.to);
    offsets[current.id] = delta;
    setVisual({ id: current.id, active: true, offsets });
  }

  function tick(time: number) {
    const current = session.current;
    if (!current?.active) return;
    const rect = current.scroll.getBoundingClientRect();
    const elapsed = current.previousTime ? Math.min(32, time - current.previousTime) : 16;
    current.previousTime = time;
    current.scroll.scrollTop += edgeScrollVelocity(current.y, rect.top, rect.bottom) * elapsed / 1000;
    paint(current);
    frame.current = requestAnimationFrame(tick);
  }

  function finish(cancelled: boolean) {
    const current = session.current;
    session.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    if (!current?.active) return;
    const to = cancelled ? current.from : current.to;
    setVisual({ id: current.id, active: false, offsets: sortOffsets(current.boxes, current.from, to) });
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      if (!cancelled && current.from !== to) onReorder(current.id, current.boxes[to].id);
      setVisual({ id: null, active: false, offsets: {} });
    }, 160);
  }

  function handleProps(id: string) {
    return {
      "aria-pressed": keyboardId === id || (visual.id === id && visual.active),
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0 || session.current || settleTimer.current) return;
        const list = listRef.current;
        const scroll = list?.closest<HTMLElement>(".sheet-body");
        if (!list || !scroll) return;
        const boxes = Array.from(list.querySelectorAll<HTMLElement>("[data-sortable-id]")).map((card) => {
          const rect = card.getBoundingClientRect();
          return { id: card.dataset.sortableId!, top: rect.top, height: rect.height };
        });
        const from = boxes.findIndex((box) => box.id === id);
        if (from < 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setKeyboardId(null);
        session.current = { id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
          x: event.clientX, y: event.clientY, scrollStart: scroll.scrollTop, scroll, boxes,
          from, to: from, active: false, previousTime: 0 };
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const current = session.current;
        if (!current || event.pointerId !== current.pointerId) return;
        current.x = event.clientX;
        current.y = event.clientY;
        if (!current.active && Math.hypot(current.x - current.startX, current.y - current.startY) >= SORT_ACTIVATION_DISTANCE) {
          current.active = true;
          frame.current = requestAnimationFrame(tick);
        }
        if (current.active) { event.preventDefault(); paint(current); }
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (session.current?.pointerId === event.pointerId) finish(false);
      },
      onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
        if (session.current?.pointerId === event.pointerId) finish(true);
      },
      onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
        if (session.current?.pointerId === event.pointerId) finish(true);
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (event.key === "Escape") { finish(true); setKeyboardId(null); return; }
        if (session.current || settleTimer.current) return;
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault(); setKeyboardId((current) => current === id ? null : id); return;
        }
        if (keyboardId !== id || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const cards = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-sortable-id]") ?? []);
        const from = cards.findIndex((card) => card.dataset.sortableId === id);
        const target = cards[from + (event.key === "ArrowUp" ? -1 : 1)];
        if (target) onReorder(id, target.dataset.sortableId!);
      },
      onBlur() { setKeyboardId(null); },
    };
  }

  function cardStyle(id: string): CSSProperties {
    return {
      transform: `translate3d(0, ${visual.offsets[id] ?? 0}px, 0)${visual.id === id && visual.active ? " scale(1.015)" : ""}`,
      transition: visual.id === id && visual.active ? "none" : `transform ${visual.id === id ? 160 : 140}ms ease-out`,
      zIndex: visual.id === id ? 2 : undefined,
    };
  }

  function cancel() {
    session.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    frame.current = null;
    settleTimer.current = null;
    setKeyboardId(null);
    setVisual({ id: null, active: false, offsets: {} });
  }

  return { listRef, handleProps, cardStyle, cancel, draggingId: visual.active ? visual.id : null, busy: visual.id !== null };
}
