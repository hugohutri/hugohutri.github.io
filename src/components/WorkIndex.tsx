import { useCallback, useEffect, useRef, useState } from "react";

import { WORK, type Work } from "../data/work";
import { IMAGES } from "../data/images";
import { SectionHead } from "./SectionHead";
import "./work.css";

export function WorkIndex() {
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<Work | null>(null);
  const [tracking, setTracking] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const raf = useRef(0);

  // the floating plate trails the cursor rather than sticking to it
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const p = pos.current;
      p.tx = e.clientX;
      p.ty = e.clientY;
      if (!started) {
        // jump, don't glide, on the very first sighting of the pointer
        started = true;
        p.x = e.clientX;
        p.y = e.clientY;
        setTracking(true);
      }
    };
    let started = false;
    const tick = () => {
      const p = pos.current;
      p.x += (p.tx - p.x) * 0.14;
      p.y += (p.ty - p.y) * 0.14;
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
      raf.current = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    setOpen((cur) => (cur === id ? null : id));
  }, []);

  return (
    <section className="work" id="work">
      <div className="shell">
        <SectionHead index="01" label="Selected work" />

        <h2 className="work__lede h2" data-reveal="">
          Twelve things<br />
          I built<span className="work__lede-mark">*</span>
        </h2>
        <p className="work__foot tag" data-reveal="">
          * a course project, a thesis, a game jam, and several that only ever
          had one user
        </p>

        <ol
          className="work__list"
          onPointerLeave={() => setHover(null)}
        >
          {WORK.map((w, i) => {
            const isOpen = open === w.id;
            return (
              <li
                key={w.id}
                className={`row${isOpen ? " is-open" : ""}`}
                data-accent={w.accent ?? "flare"}
                data-reveal=""
                style={{ ["--reveal-delay" as string]: `${Math.min(i, 6) * 45}ms` }}
                onPointerEnter={() => setHover(w)}
              >
                <button
                  className="row__head"
                  aria-expanded={isOpen}
                  aria-controls={`panel-${w.id}`}
                  onClick={() => toggle(w.id)}
                >
                  <span className="row__num mono">
                    {String(i + 1).padStart(3, "0")}
                  </span>
                  <span className="row__title">{w.title}</span>
                  <span className="row__kicker">{w.kicker}</span>
                  <span className="row__year mono">{w.year}</span>
                  <span className="row__plus" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </button>

                <div
                  className="row__panel"
                  id={`panel-${w.id}`}
                  role="region"
                  inert={!isOpen}
                >
                  <div className="row__panel-inner">
                    {w.image && (
                      <figure className="row__shot">
                        <img
                          src={IMAGES[w.image]}
                          alt={`Screenshot of ${w.title}`}
                          loading="lazy"
                          decoding="async"
                        />
                      </figure>
                    )}
                    <div className="row__body">
                      <p className="row__blurb">{w.blurb}</p>
                      {w.note && <p className="row__note mono">↳ {w.note}</p>}
                      <ul className="chips" aria-label="Stack">
                        {w.stack.map((s) => (
                          <li key={s} className="chip mono">
                            {s}
                          </li>
                        ))}
                      </ul>
                      <div className="row__links">
                        {w.live && (
                          <a
                            className="cta"
                            href={w.live}
                            target="_blank"
                            rel="noreferrer noopener"
                          >
                            Open it <span aria-hidden="true">↗</span>
                          </a>
                        )}
                        {w.repo && (
                          <a
                            className="cta cta--ghost"
                            href={w.repo}
                            target="_blank"
                            rel="noreferrer noopener"
                          >
                            Source <span aria-hidden="true">↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div
        className={`preview${tracking && hover && !open ? " is-on" : ""}`}
        ref={previewRef}
        aria-hidden="true"
      >
        <div className="preview__inner" data-accent={hover?.accent ?? "flare"}>
          {hover?.image ? (
            <img src={IMAGES[hover.image]} alt="" />
          ) : (
            <div className="preview__plate">
              <span className="mono">{hover?.year}</span>
              <span className="preview__plate-title">{hover?.title}</span>
              <span className="mono">no screenshot</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
