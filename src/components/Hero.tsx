import { useEffect, useRef, useState } from "react";

import { mountRenderer, type Stats } from "../gl/renderer";
import { SITE } from "../data/site";
import { useClock } from "../hooks/useClock";
import { useMedia } from "../hooks/useMedia";
import { FitText } from "./FitText";
import "./hero.css";

export function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const clock = useClock();
  const coarse = useMedia("(pointer: coarse)");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let handle: ReturnType<typeof mountRenderer>;
    try {
      handle = mountRenderer(canvas, setStats);
    } catch (err) {
      console.warn("[gl]", err);
      setFailed(true);
      return;
    }

    setReady(true);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const el = sectionRef.current;
        if (el) {
          const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / el.offsetHeight));
          handle.setScroll(p);
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      handle.destroy();
    };
  }, []);

  return (
    <section className="hero" ref={sectionRef} id="top">
      <div className="hero__stage">
        <canvas
          ref={canvasRef}
          className={`hero__canvas${ready ? " is-ready" : ""}`}
          aria-hidden="true"
        />
        {failed && <div className="hero__fallback" aria-hidden="true" />}

        <div className="hero__grid" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>

        <div className="hero__crop">
          <div className="hero__title">
            <p className="hero__eyebrow mono">
              <span className="hero__dot" />
              {SITE.role} — {SITE.location}
            </p>
            <FitText as="h1" className="hero__name">
              HUGO HUTRI
            </FitText>
          </div>
        </div>
      </div>

      <div className="hero__base">
        <p className="hero__blurb">
          I build things for the web. Sometimes that means a React app people use
          every day. Sometimes it means <em className="serif-i">writing a renderer
          from scratch</em> because I wanted to know how it worked.
        </p>

        <dl className="hud" aria-label="Renderer status">
          <div className="hud__row">
            <dt>renderer</dt>
            <dd>sdf raymarch</dd>
          </div>
          <div className="hud__row">
            <dt>primitives</dt>
            <dd>7 spheres · no floor</dd>
          </div>
          <div className="hud__row">
            <dt>material</dt>
            <dd>glass · ior 1.47</dd>
          </div>
          <div className="hud__row">
            <dt>buffer</dt>
            <dd>
              {stats ? `${stats.width}×${stats.height}` : failed ? "unavailable" : "…"}
            </dd>
          </div>
          <div className="hud__row">
            <dt>frame</dt>
            <dd>
              {stats ? (
                <>
                  <span className="hud__fps">{stats.fps}</span> fps · {stats.steps} steps
                </>
              ) : failed ? (
                "software"
              ) : (
                "…"
              )}
            </dd>
          </div>
          <div className="hud__row hud__row--hint">
            <dt>input</dt>
            <dd>{coarse ? "tilt your phone" : "move the cursor to move the light"}</dd>
          </div>
        </dl>

        <div className="hero__meta">
          <span className="mono">
            {clock} <span className="hero__meta-dim">EET</span>
          </span>
          <a className="hero__scroll mono" href="#work">
            Scroll
            <svg width="10" height="26" viewBox="0 0 10 26" fill="none" aria-hidden="true">
              <path d="M5 0v24M1 20l4 5 4-5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
