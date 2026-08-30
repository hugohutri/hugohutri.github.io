import { useEffect, useMemo, useRef, useState } from "react";

import { SITE } from "../data/site";
import { WORK } from "../data/work";
import "./palette.css";

export interface Command {
  id: string;
  label: string;
  hint: string;
  group: "Go" | "Open" | "Do";
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onToggleGrid: () => void;
}

function goto(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** naive subsequence match — good enough, and it never surprises you */
function fuzzy(needle: string, hay: string) {
  if (!needle) return true;
  const n = needle.toLowerCase();
  const h = hay.toLowerCase();
  let i = 0;
  for (const c of h) if (c === n[i]) i++;
  return i === n.length;
}

export function CommandPalette({ open, onClose, onToggleGrid }: Props) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = [
      { id: "go-top", label: "Top", hint: "gg", group: "Go", run: () => goto("top") },
      { id: "go-work", label: "Selected work", hint: "01", group: "Go", run: () => goto("work") },
      { id: "go-about", label: "About Hugo", hint: "02", group: "Go", run: () => goto("about") },
      { id: "go-log", label: "Trajectory", hint: "03", group: "Go", run: () => goto("log") },
      { id: "go-stack", label: "Toolkit", hint: "04", group: "Go", run: () => goto("stack") },
      { id: "go-contact", label: "Contact", hint: "05", group: "Go", run: () => goto("contact") },
    ];

    const projects: Command[] = WORK.filter((w) => w.live || w.repo).map((w) => ({
      id: `open-${w.id}`,
      label: w.title,
      hint: w.live ? "live" : "source",
      group: "Open",
      run: () => window.open(w.live ?? w.repo!, "_blank", "noopener"),
    }));

    const links: Command[] = SITE.links.map((l) => ({
      id: `link-${l.label}`,
      label: l.label,
      hint: l.handle,
      group: "Open",
      run: () => window.open(l.href, "_blank", "noopener"),
    }));

    const actions: Command[] = [
      {
        id: "copy-link",
        label: "Copy a link to this page",
        hint: "hutri.fi",
        group: "Do",
        run: () => {
          navigator.clipboard?.writeText("https://hutri.fi");
          setFlash("copied");
        },
      },
      {
        id: "grid",
        label: "Toggle the layout grid",
        hint: "for the designers",
        group: "Do",
        run: onToggleGrid,
      },
      {
        id: "bottom",
        label: "Jump to the bottom",
        hint: "G",
        group: "Do",
        run: () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
      },
    ];

    return [...nav, ...projects, ...links, ...actions];
  }, [onToggleGrid]);

  const results = useMemo(
    () => commands.filter((c) => fuzzy(query, `${c.label} ${c.hint} ${c.group}`)),
    [commands, query],
  );

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setFlash(null);
      return;
    }
    // focus after the open transition starts so it doesn't jump the page
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[data-cursor="1"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  if (!open) return null;

  const pick = (i: number) => {
    const cmd = results[i];
    if (!cmd) return;
    cmd.run();
    if (cmd.id !== "copy-link") onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
      e.preventDefault();
      setCursor((c) => (c + 1) % Math.max(1, results.length));
    } else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
      e.preventDefault();
      setCursor((c) => (c - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(cursor);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = "";

  return (
    <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
      <button className="palette__scrim" onClick={onClose} tabIndex={-1} aria-label="Close" />
      <div className="palette__box" onKeyDown={onKeyDown}>
        <div className="palette__field">
          <span className="palette__prompt mono" aria-hidden="true">:</span>
          <input
            ref={inputRef}
            className="palette__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="jump, open, do…"
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
          />
          <span className="palette__esc mono">esc</span>
        </div>

        <ul className="palette__list" ref={listRef} role="listbox">
          {results.length === 0 && (
            <li className="palette__empty mono">nothing matches “{query}”</li>
          )}
          {results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id}>
                {header && <div className="palette__group mono">{header}</div>}
                <button
                  className={`palette__item${i === cursor ? " is-cursor" : ""}`}
                  data-cursor={i === cursor ? "1" : undefined}
                  role="option"
                  aria-selected={i === cursor}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => pick(i)}
                >
                  <span className="palette__item-label">{c.label}</span>
                  <span className="palette__item-hint mono">
                    {flash && c.id === "copy-link" ? "copied ✓" : c.hint}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="palette__foot mono">
          <span>↑↓ / ctrl-n ctrl-p move</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
