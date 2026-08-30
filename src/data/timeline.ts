export type Kind = "work" | "study" | "ship";

export interface Entry {
  year: string;
  kind: Kind;
  title: string;
  org?: string;
  detail: string;
}

/** Reverse-chronological. Read it like a git log. */
export const TIMELINE: Entry[] = [
  {
    year: "2026",
    kind: "work",
    title: "Software Developer",
    org: "Thril",
    detail:
      "Building the app Finns use to book a padel court, find a game and show up on time. Sports tech, real users, real weekends.",
  },
  {
    year: "2025",
    kind: "ship",
    title: "Istu",
    detail:
      "Shipped a seat planner with a constraint optimiser. Other people started using it, which was not the plan.",
  },
  {
    year: "2023",
    kind: "ship",
    title: "Junction",
    detail:
      "Built a wellbeing app in two days at Europe's largest hackathon. Slept afterwards.",
  },
  {
    year: "2022",
    kind: "work",
    title: "Full-stack Developer",
    org: "Taito United",
    detail:
      "React, React Native, Python. Web and mobile products from first commit to production.",
  },
  {
    year: "2022",
    kind: "study",
    title: "MSc, Software Engineering",
    org: "LUT University",
    detail: "Master's degree. The thesis was easier than the ray tracer.",
  },
  {
    year: "2021",
    kind: "study",
    title: "BSc thesis: crowd sensing over Bluetooth",
    org: "LUT University",
    detail:
      "Counting the people in a room without pointing a camera at anyone.",
  },
  {
    year: "2020",
    kind: "work",
    title: "Software Consultant",
    org: "Visma Consulting",
    detail:
      "Two years of client work — React, React Native, TypeScript, Python. Where I learned that most of the job is reading someone else's code.",
  },
  {
    year: "2019",
    kind: "ship",
    title: "First real commit",
    detail:
      "A ray tracer in C++, an AVL tree in C, and an operating systems course that hurt. Everything else grew out of that year.",
  },
];
