import { useEffect, useRef } from "react";
import "./cursor.css";

const INTERACTIVE = "a, button, input, [role='button'], .row__head, summary";

/**
 * A ring that trails the pointer and locks on to whatever is under it.
 * Fine pointers only — the native cursor is only hidden once this mounts, so a
 * JS failure never leaves anyone without one.
 */
export function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    document.documentElement.dataset.cursor = "custom";

    const ring = ringRef.current!;
    const dot = dotRef.current!;
    const p = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
    let raf = 0;

    const move = (e: PointerEvent) => {
      p.tx = e.clientX;
      p.ty = e.clientY;
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;

      const el = (e.target as Element)?.closest?.(INTERACTIVE);
      ring.dataset.state = el ? "lock" : "idle";
    };

    const tick = () => {
      p.x += (p.tx - p.x) * 0.18;
      p.y += (p.ty - p.y) * 0.18;
      ring.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(tick);
    };

    const leave = () => (ring.style.opacity = dot.style.opacity = "0");
    const enter = () => (ring.style.opacity = dot.style.opacity = "1");
    const down = () => (ring.dataset.press = "1");
    const up = () => delete ring.dataset.press;

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    raf = requestAnimationFrame(tick);

    return () => {
      delete document.documentElement.dataset.cursor;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <>
      <div className="cursor-ring" ref={ringRef} data-state="idle" aria-hidden="true" />
      <div className="cursor-dot" ref={dotRef} aria-hidden="true" />
    </>
  );
}
