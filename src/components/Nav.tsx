import { useEffect, useState } from "react";
import "./nav.css";

const SECTIONS = [
  { id: "work", label: "Work" },
  { id: "about", label: "About" },
  { id: "log", label: "Log" },
  { id: "stack", label: "Stack" },
  { id: "contact", label: "Contact" },
];

interface Props {
  onOpenPalette: () => void;
}

export function Nav({ onOpenPalette }: Props) {
  const [stuck, setStuck] = useState(false);
  const [active, setActive] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const [mac, setMac] = useState(true);

  useEffect(() => {
    setMac(/mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent));
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setStuck(y > window.innerHeight * 0.6);
        const max = document.body.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? y / max : 0);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div
        className="progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
      <header className={`nav${stuck ? " is-stuck" : ""}`}>
        <a className="nav__mark" href="#top">
          <span className="nav__mark-glyph" aria-hidden="true">◼</span>
          hutri<span className="nav__mark-dim">.fi</span>
        </a>

        <nav className="nav__links" aria-label="Sections">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={active === s.id ? "is-active" : undefined}
            >
              {s.label}
            </a>
          ))}
        </nav>

        <button className="nav__cmd" onClick={onOpenPalette}>
          <span className="nav__cmd-label">Menu</span>
          <kbd>{mac ? "⌘" : "Ctrl"}</kbd>
          <kbd>K</kbd>
        </button>
      </header>
    </>
  );
}
