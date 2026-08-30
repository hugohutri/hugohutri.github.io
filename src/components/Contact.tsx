import { BUILT, COMMIT, SITE } from "../data/site";
import { FitText } from "./FitText";
import { SectionHead } from "./SectionHead";
import "./contact.css";

export function Contact() {
  return (
    <footer className="contact" id="contact">
      <div className="shell">
        <SectionHead index="05" label="Say something" />

        <p className="contact__lead" data-reveal="">
          I'm always up for a good problem — a product that needs building, a
          render that won't converge, or an argument about whether that should
          have been CSS.
        </p>

        <a className="contact__mail" href={`mailto:${SITE.email}`} data-reveal="">
          <FitText className="contact__mail-type">HUGO@HUTRI.FI</FitText>
        </a>

        <ul className="contact__links">
          {SITE.links.map((l, i) => (
            <li
              key={l.label}
              data-reveal=""
              style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}
            >
              <a href={l.href} target="_blank" rel="noreferrer noopener">
                <span className="contact__link-label">{l.label}</span>
                <span className="contact__link-handle mono">{l.handle}</span>
                <span className="contact__link-arrow" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="colophon">
          <div className="colophon__col">
            <span className="colophon__k mono">Colophon</span>
            <p>
              Archivo and JetBrains Mono, set on a five-column grid. The scene at
              the top is a signed-distance-field raymarcher in ~200 lines of
              GLSL. React 19, Vite, hand-written CSS, no UI framework.
            </p>
          </div>
          <div className="colophon__col">
            <span className="colophon__k mono">Privacy</span>
            <p>
              No cookies, no analytics, no trackers, no fonts phoned home. This
              page does not know you were here.
            </p>
          </div>
          <div className="colophon__col">
            <span className="colophon__k mono">Build</span>
            <p className="mono colophon__build">
              {COMMIT} · {BUILT}
              <br />
              deployed from master by a robot
            </p>
          </div>
        </div>

        <div className="contact__base">
          <span className="mono">© {new Date().getFullYear()} {SITE.name}</span>
          <a className="mono contact__top" href="#top">
            Back to the top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
