"use client";

import { useEffect, useRef, useState } from "react";

const HOVER_DELAY_MS = 500;
const PHOTO_HOLD_MS = 1500;
const VIDEO_HOLD_MS = 4000;

/**
 * The "card comes alive" mechanic shared by every living-content surface:
 * desktop hover (after a short delay) cycles through ranked media; touch
 * devices activate instead when the element is substantially in view.
 * Photos hold briefly, video holds a little longer, both capped so nothing
 * runs away. Each caller gets its own independent timers/observer.
 */
export function useMediaPreview<T extends { type: "photo" | "video" }>(items: T[]) {
  const elementRef = useRef<HTMLElement | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [index, setIndex] = useState<number | null>(null);

  const hasItems = items.length > 0;

  function clearTimers() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    if (cycleTimer.current) clearTimeout(cycleTimer.current);
    hoverTimer.current = null;
    cycleTimer.current = null;
  }

  function start() {
    if (!hasItems) return;
    setIndex(0);
  }

  function stop() {
    clearTimers();
    setIndex(null);
  }

  function onMouseEnter() {
    if (!hasItems) return;
    hoverTimer.current = setTimeout(start, HOVER_DELAY_MS);
  }

  function onMouseLeave() {
    stop();
  }

  useEffect(() => {
    if (index == null) return;
    const current = items[index % items.length];
    cycleTimer.current = setTimeout(
      () => setIndex((i) => ((i ?? 0) + 1) % items.length),
      current.type === "video" ? VIDEO_HOLD_MS : PHOTO_HOLD_MS,
    );
    return () => {
      if (cycleTimer.current) clearTimeout(cycleTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Touch/no-hover devices: the element substantially in view activates
  // instead of hover. Desktop relies on hover alone, so this only wires up
  // where the device genuinely has no hover input.
  useEffect(() => {
    if (!hasItems) return;
    if (typeof window === "undefined" || !window.matchMedia("(hover: none)").matches) return;
    const el = elementRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.75) start();
        else stop();
      },
      { threshold: [0, 0.75, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasItems]);

  return {
    elementRef,
    activeIndex: index,
    activeItem: index != null ? items[index % items.length] : null,
    onMouseEnter,
    onMouseLeave,
  };
}
