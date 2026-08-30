import { useEffect } from "react";

/**
 * Reveals every `[data-reveal]` element once it comes into view, then leaves it
 * alone — nothing re-animates when you scroll back up, which is the single most
 * annoying thing a portfolio can do.
 *
 * This deliberately does NOT use IntersectionObserver. The hidden state clips
 * the element with `clip-path: inset(0 0 100% 0)`, and a clipped element has an
 * empty intersection rect, so the observer would report it as never intersecting
 * and nothing below the hero would ever appear. `getBoundingClientRect()` reads
 * the layout box, which clipping doesn't touch.
 */
export function useReveal() {
  useEffect(() => {
    let queued = 0;
    let pending: HTMLElement[] = [];

    const collect = () => {
      pending = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal=""]'),
      );
    };

    const check = () => {
      queued = 0;
      if (!pending.length) return;

      const line = window.innerHeight * 0.88;
      const still: HTMLElement[] = [];

      for (const el of pending) {
        // anything at or above the trigger line is shown — including whatever
        // is already scrolled past, so deep-linking never strands a section
        if (el.getBoundingClientRect().top < line) {
          el.dataset.reveal = "in";
        } else {
          still.push(el);
        }
      }
      pending = still;
    };

    const schedule = () => {
      if (queued) return;
      queued = requestAnimationFrame(check);
    };

    const rescan = () => {
      collect();
      schedule();
    };

    rescan();
    // a second pass once webfonts land and reflow everything
    document.fonts?.ready.then(rescan);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", rescan);

    // React re-renders reset data-reveal back to "" on anything not yet shown,
    // and the palette adds nodes; coalesce those into one rescan per frame
    let moQueued = 0;
    const mo = new MutationObserver(() => {
      if (moQueued) return;
      moQueued = requestAnimationFrame(() => {
        moQueued = 0;
        rescan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (queued) cancelAnimationFrame(queued);
      if (moQueued) cancelAnimationFrame(moQueued);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", rescan);
      mo.disconnect();
    };
  }, []);
}
