export interface Work {
  id: string;
  title: string;
  kicker: string;
  year: string;
  yearSort: number;
  blurb: string;
  stack: string[];
  repo?: string;
  live?: string;
  image?: string;
  accent?: "flare" | "jade" | "amber" | "cobalt";
  note?: string;
}

export const WORK: Work[] = [
  {
    id: "istu",
    title: "Istu",
    kicker: "Seat planner for events",
    year: "2025",
    yearSort: 2025,
    blurb:
      "A canvas editor for seating a room. Drag tables around, or hand it your guest list and let the optimiser solve who sits next to whom. It turns out the classic 'don't put these two at the same table' problem is a genuinely nasty constraint solve — and also the only reason anyone has ever thanked me for a side project.",
    stack: ["TypeScript", "React", "Vite", "Canvas", "Styled Components"],
    repo: "https://github.com/hugohutri/istu",
    live: "https://hutri.fi/istu",
    accent: "jade",
    note: "11 ★ on GitHub — my most-used side project",
  },
  {
    id: "raytracer",
    title: "Ray Tracer",
    kicker: "C++, no engine, no libraries",
    year: "2019",
    yearSort: 2019,
    blurb:
      "A ray tracer written from nothing: no rendering engine, no graphics library. Just pixels, vectors, and the Phong reflection model. I wrote every intersection test by hand, watched it take minutes per frame, then threaded it until it didn't. The reason the top of this page looks the way it does.",
    stack: ["C++", "Multithreading", "Linear algebra"],
    repo: "https://github.com/hugohutri/ray-tracer",
    image: "raytracer",
    accent: "flare",
  },
  {
    id: "digits-3d",
    title: "Digits 3D",
    kicker: "Genetic algorithm ✕ neural networks",
    year: "2021",
    yearSort: 2021,
    blurb:
      "Classifying numbers drawn in mid-air. A multi-model neural network trained by a genetic algorithm — implemented in raw MATLAB with the high-level functions explicitly forbidden. So we wrote the backprop, the crossover and the mutation ourselves. Three of us, one course, a lot of matrices.",
    stack: ["MATLAB", "Neural networks", "Genetic algorithms"],
    repo: "https://github.com/hugohutri/digits-3d",
    image: "digits-3d",
    accent: "amber",
  },
  {
    id: "bt-sensor",
    title: "Counting People With Bluetooth",
    kicker: "Bachelor's thesis",
    year: "2021",
    yearSort: 2021.5,
    blurb:
      "My BSc was about visualising how many people are nearby without a camera. A Bluetooth sensor on a Linux box scanning for devices, a Python service to make sense of the noise, and a TypeScript front end turning a crowd into something you could actually look at.",
    stack: ["Python", "Bluetooth", "Linux", "TypeScript"],
    repo: "https://github.com/hugohutri/bt-data-server",
    image: "bt-sensor",
    accent: "cobalt",
  },
  {
    id: "minecraft",
    title: "Minecraft Plugins",
    kicker: "10 000+ lines of TypeScript, for fun",
    year: "2019 — 2021",
    yearSort: 2020.5,
    blurb:
      "Dozens of gameplay features and plugins written in TypeScript, plus the pixel art to go with them. I led a group of 5–8 people building it. Nobody paid us and nobody asked for it, which is exactly why it taught me more about TypeScript, code review and shipping to real users than any course did.",
    stack: ["TypeScript", "Pixel art", "Linux", "Team lead"],
    image: "minecraft",
    accent: "jade",
  },
  {
    id: "kyykka",
    title: "Jappe",
    kicker: "A Telegram bot that knows kyykkä",
    year: "2022",
    yearSort: 2022,
    blurb:
      "Kyykkä is a Finnish game involving throwing a wooden bat at wooden blocks on ice, and it has a surprisingly good API. Jappe reads it: match results, player rankings, predicted scores for games that haven't happened yet, and calendar invites so you actually show up.",
    stack: ["TypeScript", "Jest", "REST", "ts-node"],
    repo: "https://github.com/hugohutri/kyykka-jappe",
    image: "kyykkajappe",
    accent: "amber",
  },
  {
    id: "terminal-chess",
    title: "Terminal Chess",
    kicker: "Graphical chess in a TTY",
    year: "2020",
    yearSort: 2020,
    blurb:
      "Chess that renders properly inside a terminal — real board, real pieces, real colours — as long as your terminal does truecolor. Written in Python because I wanted to see how far you could push a grid of characters.",
    stack: ["Python", "Linux", "ANSI truecolor"],
    repo: "https://github.com/hugohutri/terminal-chess",
    image: "terminal-chess",
    accent: "cobalt",
  },
  {
    id: "planetfix",
    title: "PlanetFix",
    kicker: "48 hours at Finnish Game Jam",
    year: "2020",
    yearSort: 2020.2,
    blurb:
      "A Unity game built in a single weekend, back when the theme wrote itself: save the planet from Covid by dropping enormous domes over its cities. Two days, no sleep, one shipped game.",
    stack: ["C#", "Unity", "Game jam"],
    repo: "https://github.com/hugohutri/Planetfix",
    image: "planetfix",
    accent: "jade",
  },
  {
    id: "cluster-css",
    title: "Cluster Logo, In CSS",
    kicker: "No images. No SVG. Just CSS.",
    year: "2022",
    yearSort: 2022.3,
    blurb:
      "I rebuilt our student association's logo using nothing but HTML elements and CSS — no image files, no vectors, no cheating. A pointless constraint, which is the best kind, and the fastest way I know to actually learn a layout engine.",
    stack: ["CSS", "HTML", "Stubbornness"],
    repo: "https://github.com/hugohutri/cluster-logo-css",
    live: "https://hutri.fi/cluster-logo-css/",
    image: "cluster-css",
    accent: "flare",
  },
  {
    id: "picatso",
    title: "Picatso",
    kicker: "Drawing party game",
    year: "2020",
    yearSort: 2020.1,
    blurb:
      "One of my first React projects, built during Visma's React Code Camp: a multiplayer drawing game you play in a room full of people with phones. It's where the whole front-end thing started.",
    stack: ["React", "JavaScript", "Node.js", "Express"],
    repo: "https://github.com/hugohutri/picatso",
    image: "picatso1",
    accent: "amber",
  },
  {
    id: "bots",
    title: "Bots, Assorted",
    kicker: "Discord & Telegram, 5+ of them",
    year: "2020 —",
    yearSort: 2021.2,
    blurb:
      "GitHub automation, meme generation with face recognition, and several things that exist purely because a group chat demanded them. Python and TypeScript, deployed to whatever box was cheapest.",
    stack: ["Python", "TypeScript", "OpenCV"],
    image: "bot",
    accent: "cobalt",
  },
  {
    id: "this-site",
    title: "This Page",
    kicker: "The ray tracer, seven years later",
    year: "2026",
    yearSort: 2026,
    blurb:
      "The scene at the top is not a video and not an image. It's a signed-distance-field raymarcher running in a fragment shader — the same maths as the 2019 C++ ray tracer, except your GPU does it every frame while you move the light around. The spheres are real glass: refraction through the interior, Beer-Lambert absorption over the path length, dispersion at the edges. React 19, Vite, TypeScript, hand-written CSS, zero UI frameworks.",
    stack: ["WebGL", "GLSL", "React 19", "TypeScript", "Vite"],
    repo: "https://github.com/hugohutri/hugohutri.github.io",
    accent: "flare",
  },
];
