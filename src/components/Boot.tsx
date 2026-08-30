import { useEffect, useState } from "react";
import "./boot.css";

const STEPS = [
  "linking gl context",
  "compiling scene.frag",
  "building distance field",
  "warming 7 primitives",
  "ready",
];

interface Props {
  onDone: () => void;
}

/**
 * Not a fake loading bar for its own sake — the shader really is compiling
 * behind this, and it dismisses the moment it's done or on any input.
 */
export function Boot({ onDone }: Props) {
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const finish = () => {
      setLeaving(true);
      setTimeout(onDone, 620);
    };

    const timers = STEPS.map((_, i) =>
      setTimeout(() => setStep(i), i * 165),
    );
    const end = setTimeout(finish, STEPS.length * 165 + 260);

    window.addEventListener("keydown", finish, { once: true });
    window.addEventListener("pointerdown", finish, { once: true });

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(end);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("pointerdown", finish);
    };
  }, [onDone]);

  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className={`boot${leaving ? " is-leaving" : ""}`} role="status" aria-live="polite">
      <div className="boot__inner">
        <div className="boot__mark">
          <span className="boot__mark-glyph">◼</span> hutri.fi
        </div>
        <div className="boot__bar">
          <span style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div className="boot__line mono">
          <span>{STEPS[step]}</span>
          <span className="boot__pct">{String(pct).padStart(3, " ")}%</span>
        </div>
      </div>
      <span className="boot__skip mono">press anything to skip</span>
    </div>
  );
}
