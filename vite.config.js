import { existsSync } from "node:fs";
import { defineConfig } from "vite";
import { projects } from "./projects.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Turns projects.js into sections at build time, so the page has them without any JavaScript.
function projectSections() {
  const section = (p) => `<section id="${p.id}" data-at="project"${p.big ? " data-big" : ""}><div class="cap">
  ${p.picture ? `<img class="pic" src="/src/pictures/${esc(p.picture)}" alt="${esc(p.alt ?? "")}" loading="lazy">` : ""}
  <h2>${esc(p.title)}</h2>
  ${[p.text].flat().map((t) => `<p>${esc(t)}</p>`).join("\n  ")}
  ${p.made ? `<p class="made">${esc(p.made)}</p>` : ""}
  ${p.links ? `<p class="go">${Object.entries(p.links).map(([label, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`).join(" ")}</p>` : ""}
</div></section>`;

  return {
    name: "project-sections",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const all = projects.flatMap((p) => [p, ...(p.stops ?? [])]).map((p) => ({ ...p, id: p.id ?? slug(p.title) }));
        const taken = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
        for (const p of all) {
          if (taken.has(p.id)) throw new Error(`projects.js: "${p.id}" is already used on the page. Give "${p.title}" another id.`);
          taken.add(p.id);
          if (p.picture && !existsSync(new URL(`./src/pictures/${p.picture}`, import.meta.url))) throw new Error(`projects.js: src/pictures/${p.picture} is missing (${p.title}).`);
        }
        return html
          .replace("<!-- projects -->", () => all.map(section).join("\n\n"))
          .replace('href="#work"', `href="#${all[0].id}"`);
      },
    },
  };
}

export default defineConfig({
  plugins: [projectSections()],
  build: { target: "es2022", cssTarget: "chrome110", assetsInlineLimit: 0 },
});
