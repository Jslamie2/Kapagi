import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Full-screen helper for the game's maps. Tries the native Fullscreen
 * API first; when the host webview refuses it (sandboxed iframes often
 * do), falls back to a full-viewport overlay — the component renders
 * itself through a portal with `overlayFull` styling so it still takes
 * the whole screen. Escape closes the overlay fallback; the native
 * mode is tracked through `fullscreenchange`.
 */
export function useFullscreen<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const [nativeFull, setNativeFull] = useState(false);
  const [overlayFull, setOverlayFull] = useState(false);

  useEffect(() => {
    const onChange = () => {
      setNativeFull(!!ref.current && document.fullscreenElement === ref.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!overlayFull) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlayFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlayFull]);

  const isFull = nativeFull || overlayFull;

  const toggle = useCallback(async () => {
    if (overlayFull) {
      setOverlayFull(false);
      return;
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
      return;
    }
    const el = ref.current;
    if (!el) {
      setOverlayFull(true);
      return;
    }
    try {
      const p = el.requestFullscreen();
      if (p && typeof p.catch === "function") {
        p.catch(() => setOverlayFull(true));
      }
    } catch {
      setOverlayFull(true);
    }
  }, [overlayFull]);

  const exit = useCallback(async () => {
    setOverlayFull(false);
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
    }
  }, []);

  return { ref, isFull, overlayFull, toggle, exit };
}
