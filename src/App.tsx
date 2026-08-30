import { useCallback, useEffect, useRef, useState } from "react";

import { Boot } from "./components/Boot";
import { CommandPalette } from "./components/CommandPalette";
import { Contact } from "./components/Contact";
import { Cursor } from "./components/Cursor";
import { Hero } from "./components/Hero";
import { Log } from "./components/Log";
import { Nav } from "./components/Nav";
import { Stack } from "./components/Stack";
import { Statement } from "./components/Statement";
import { WorkIndex } from "./components/WorkIndex";
import { useReveal } from "./hooks/useReveal";

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

export function App() {
  const [booting, setBooting] = useState(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      return !sessionStorage.getItem("booted");
    } catch {
      return true;
    }
  });
  const [palette, setPalette] = useState(false);
  const [grid, setGrid] = useState(false);
  const lastKey = useRef<{ key: string; at: number }>({ key: "", at: 0 });

  useReveal();

  const finishBoot = useCallback(() => {
    try {
      sessionStorage.setItem("booted", "1");
    } catch {
      /* private mode — a second boot animation is not the end of the world */
    }
    setBooting(false);
  }, []);

  const toggleGrid = useCallback(() => setGrid((g) => !g), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }

      if (isTyping(e.target)) return;

      if (e.key === "/" || e.key === "?") {
        e.preventDefault();
        setPalette(true);
        return;
      }

      // vim: gg to the top, G to the bottom
      if (e.key === "g" && !e.shiftKey) {
        const now = performance.now();
        if (lastKey.current.key === "g" && now - lastKey.current.at < 500) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          lastKey.current = { key: "", at: 0 };
        } else {
          lastKey.current = { key: "g", at: now };
        }
        return;
      }

      if (e.key === "G") {
        window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
      }

      lastKey.current = { key: e.key, at: performance.now() };
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = palette ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [palette]);

  useEffect(() => {
    // one hello for anyone who opens the console — they're the target audience
    console.log(
      "%c◼ hutri.fi",
      "color:#FF3B1F;font:600 14px ui-monospace,monospace",
      "\nThe scene up top is a raymarched SDF in a fragment shader.\nSource: https://github.com/hugohutri/hugohutri.github.io\nPress ⌘K.",
    );
  }, []);

  return (
    <>
      {booting && <Boot onDone={finishBoot} />}
      <Cursor />

      <a className="skip-link" href="#work">
        Skip to the work
      </a>

      <Nav onOpenPalette={() => setPalette(true)} />

      <main>
        <Hero />
        <WorkIndex />
        <Statement />
        <Log />
        <Stack />
      </main>

      <Contact />

      {grid && (
        <div className="gridlines" aria-hidden="true">
          <div className="gridlines__inner">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        </div>
      )}

      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        onToggleGrid={toggleGrid}
      />

      <div className="grain" aria-hidden="true" />
    </>
  );
}
