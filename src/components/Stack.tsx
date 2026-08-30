import { STACK } from "../data/stack";
import { SectionHead } from "./SectionHead";
import "./stack.css";

const NOW = new Date().getFullYear();
const OLDEST = 2019;

export function Stack() {
  return (
    <section className="stack" id="stack">
      <div className="shell">
        <SectionHead index="04" label="Toolkit" />

        <p className="stack__note" data-reveal="">
          No badge wall. The bar is years of shipped use, not enthusiasm.
        </p>

        <div className="stack__grid">
          {STACK.map((group, gi) => (
            <div
              className="group"
              key={group.label}
              data-reveal=""
              style={{ ["--reveal-delay" as string]: `${gi * 90}ms` }}
            >
              <h3 className="group__label mono">{group.label}</h3>
              <ul className="group__list">
                {group.items.map((item) => {
                  const years = Math.max(1, NOW - item.since);
                  const pct = (years / (NOW - OLDEST)) * 100;
                  return (
                    <li className="tool" key={item.name}>
                      <span className="tool__name">{item.name}</span>
                      {item.note && <span className="tool__note">{item.note}</span>}
                      <span className="tool__years mono">{years}y</span>
                      <span className="tool__bar" aria-hidden="true">
                        <span style={{ width: `${Math.min(100, pct)}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
