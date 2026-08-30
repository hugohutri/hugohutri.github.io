export const SITE = {
  name: "Hugo Hutri",
  first: "Hugo",
  last: "Hutri",
  role: "Software Developer",
  roles: ["Frontend", "Full-stack", "React Native", "Shaders at 2am"],
  location: "Finland",
  timezone: "Europe/Helsinki",
  email: "hugo@hutri.fi",
  blurb:
    "Software developer from Finland. Mostly React and TypeScript, occasionally C++ and a GPU.",
  links: [
    { label: "GitHub", href: "https://github.com/hugohutri", handle: "@hugohutri" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/hugo-hutri", handle: "hugo-hutri" },
    { label: "Email", href: "mailto:hugo@hutri.fi", handle: "hugo@hutri.fi" },
  ],
} as const;

export const COMMIT = __COMMIT__;
export const BUILT = __BUILT__;
