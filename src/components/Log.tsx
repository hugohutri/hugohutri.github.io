import { TIMELINE, type Kind } from "../data/timeline";
import { SectionHead } from "./SectionHead";
import "./log.css";

const GLYPH: Record<Kind, string> = {
  work: "■",
  study: "◇",
  ship: "▲",
};

const KIND_LABEL: Record<Kind, string> = {
  work: "job",
  study: "study",
  ship: "shipped",
};

export function Log() {
  return (
    <section className="log" id="log">
      <div className="shell">
        <SectionHead index="03" label="Trajectory" />

        <div className="log__head">
          <h2 className="h2" data-reveal="">
            2019<span className="log__arrow">→</span>now
          </h2>
          <p className="log__sub" data-reveal="">
            Reverse chronological, like a git log. The C course at the bottom is
            still doing more work than it gets credit for.
          </p>
        </div>

        <ol className="log__list">
          {TIMELINE.map((e, i) => (
            <li
              key={`${e.year}-${e.title}`}
              className="entry"
              data-kind={e.kind}
              data-reveal=""
              style={{ ["--reveal-delay" as string]: `${Math.min(i, 8) * 60}ms` }}
            >
              <div className="entry__year mono">{e.year}</div>
              <div className="entry__rail" aria-hidden="true">
                <span className="entry__glyph">{GLYPH[e.kind]}</span>
              </div>
              <div className="entry__main">
                <h3 className="entry__title">
                  {e.title}
                  {e.org && <span className="entry__org"> — {e.org}</span>}
                </h3>
                <p className="entry__detail">{e.detail}</p>
              </div>
              <div className="entry__kind mono">{KIND_LABEL[e.kind]}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
