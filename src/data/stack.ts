export interface StackGroup {
  label: string;
  items: { name: string; since: number; note?: string }[];
}

/** `since` drives the depth bar — years of actual, shipped use. */
export const STACK: StackGroup[] = [
  {
    label: "Daily",
    items: [
      { name: "TypeScript", since: 2019 },
      { name: "React", since: 2020 },
      { name: "React Native", since: 2021 },
      { name: "Node.js", since: 2020 },
      { name: "CSS", since: 2019, note: "properly, not begrudgingly" },
    ],
  },
  {
    label: "Comfortable",
    items: [
      { name: "Python", since: 2020 },
      { name: "Docker", since: 2021 },
      { name: "AWS", since: 2022 },
      { name: "GitHub Actions", since: 2021 },
      { name: "Vite", since: 2022 },
      { name: "Linux", since: 2019 },
    ],
  },
  {
    label: "When it's the right tool",
    items: [
      { name: "C++", since: 2019, note: "ray tracing, mostly" },
      { name: "GLSL", since: 2026 },
      { name: "C#", since: 2020, note: "Unity" },
      { name: "MATLAB", since: 2021, note: "under duress" },
      { name: "Neovim", since: 2022, note: "the dotfiles are public" },
    ],
  },
];
