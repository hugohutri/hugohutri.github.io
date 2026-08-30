import { IMAGES } from "../data/images";
import { SectionHead } from "./SectionHead";
import "./statement.css";

export function Statement() {
  return (
    <section className="statement" id="about">
      <div className="shell">
        <SectionHead index="02" label="Who is typing" />

        <div className="statement__grid">
          <figure className="portrait" data-reveal="">
            <div className="portrait__frame">
              <img
                src={IMAGES.profile}
                alt="Hugo Hutri"
                width={640}
                height={640}
                loading="lazy"
                decoding="async"
              />
              <span className="portrait__wash" aria-hidden="true" />
            </div>
            <figcaption className="portrait__cap mono">
              <span>Hugo Hutri</span>
              <span className="portrait__cap-dim">somewhere above 60°N</span>
            </figcaption>
          </figure>

          <div className="statement__body">
            <p className="statement__lead" data-reveal="">
              I started with a ray tracer in C++ and an operating systems course
              that nearly finished me. Seven years later I mostly write React and
              TypeScript — but the reason I do any of it hasn't changed.
            </p>

            <blockquote className="statement__quote" data-reveal="">
              <p className="serif-i">
                The good part is always the same: a hard problem turns out to
                have a clean shape, and then you get to build it.
              </p>
            </blockquote>

            <div className="statement__cols" data-reveal="">
              <p>
                I'm a software developer from Finland with a Master's in Software
                Engineering from LUT University. Two years of client work at
                Visma taught me that most of the job is reading code somebody
                else wrote. After that, product work at Taito United — web and
                mobile, first commit to production.
              </p>
              <p>
                These days I build sports tech at <strong>Thril</strong>, the app
                you open to book a padel court, find a game and actually show up.
                Real users, real weekends, real bug reports on Sunday morning.
              </p>
              <p>
                Off the clock it's Neovim configs I will never finish, kyykkä,
                and side projects with a user base of one. That's where the
                ray tracer came from, and the reason there's one running at the
                top of this page.
              </p>
            </div>

            <ul className="facts" data-reveal="">
              <li>
                <span className="facts__k mono">Based</span>
                <span className="facts__v">Finland · EET</span>
              </li>
              <li>
                <span className="facts__k mono">Degree</span>
                <span className="facts__v">MSc Software Engineering, LUT</span>
              </li>
              <li>
                <span className="facts__k mono">Writing</span>
                <span className="facts__v">TypeScript since 2019</span>
              </li>
              <li>
                <span className="facts__k mono">Editor</span>
                <span className="facts__v">Neovim — the dotfiles are public</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
