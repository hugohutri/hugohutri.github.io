/**
 * The projects, in the order they come up on the track. Add, remove or reorder entries here
 * and the page does the rest: a puddle each, spread evenly over the wet part of the straight.
 *
 *   title    heading, and the painted reflection if there is no picture
 *   text     one paragraph, or a list of them
 *   made     optional small print: what it's built with, when
 *   picture  optional file in src/pictures/, about 1024 x 640. Cropped to fit from the top.
 *   alt      what the picture shows, for people who can't see it
 *   links    optional, { label: address }
 *   big      true for a bigger puddle
 *   stops    optional, more puddles about the same project, each with the fields above
 *   id       optional address on the page (hutri.fi/#id). Made from the title if left out.
 */
export const projects = [
  {
    title: "Thril",
    big: true,
    text: [
      "One app for every way to move. Find a padel court, a golf simulator or a pilates class nearby, book it, split the bill, and find someone to play with.",
      "I’m most proud of this one. As a founding engineer, my main focus was the app itself, on both mobile and web.",
    ],
    made: "100+ venues, 50,000+ active people, nearly 50 sports.",
    picture: "thril.webp",
    alt: "Three phones showing the Thril app: paying for a court together, winning a league, and a venue on the map",
    links: { "See Thril": "https://thril.fi/en/", "App Store": "https://apps.apple.com/fi/app/thril-discover-sports-nearby/id6483861446" },
    stops: [
      {
        id: "thril-venues",
        title: "The other half of Thril",
        text: "The system venues run their whole business on: calendar, payments, memberships, marketing. I worked on the business portal, and on the backend that keeps both halves in step. A small piece of Inno, its AI assistant, is mine too.",
        made: "Three developers, in the top ten percent of LinearB’s 2026 engineering benchmark.",
        picture: "thril-venues.webp",
        alt: "Thril’s calendar for venues: a day of bookings across tennis, padel and golf",
        links: { "The booking system": "https://thril.fi/en/booking-system/", "About the team (in Finnish)": "https://thril.fi/blog/koodia-jolla-on-sielu-ja-vauhtia/" },
      },
    ],
  },
  {
    title: "Kalakone",
    text: [
      "An AI-native operating system for fish farms. Every tank, transfer, feeding and treatment in one place, with growth estimates, feed stock and official paperwork that keep themselves up to date.",
      "The AI integration is the heart of it. Kalakone’s own MCP server opens the whole farm to AI assistants, so running the books is as simple as saying what happened. In use at a working farm.",
    ],
    made: "TypeScript, React, Cloudflare Workers, SQLite, MCP. 2026.",
    picture: "kalakone.webp",
    alt: "Kalakone’s map of a fish farm: eight numbered tanks beside a river",
    links: { "See Kalakone (in Finnish)": "https://kalakone-esittely.hutri.fi" },
  },
  {
    title: "Istu",
    text: "A seat planner for events. Drag the tables around, or hand it a guest list and let the optimiser decide who sits next to whom. “Not those two together” turns out to be a nasty constraint problem.",
    made: "TypeScript, React, Canvas. 2025. 11 stars on GitHub, my most-used side project.",
    picture: "istu.webp",
    alt: "Istu’s editor: tables with guests’ initials on the seats around them",
    links: { "Open Istu": "https://hutri.fi/istu", Source: "https://github.com/hugohutri/istu" },
  },
  {
    title: "This page",
    text: [
      "A running track that exists only as arithmetic. Every crumb of rubber, every puddle and the sunrise come out of a few hundred lines of shader code. No 3D library, no models, no video.",
      "The water is wet, by the way. Go on, touch it.",
    ],
    made: "WebGL 2, GLSL, no framework. 2026.",
    picture: "page.webp",
    alt: "The first view of this page: MOI painted on a wet blue running track",
    links: { Source: "https://github.com/hugohutri/hugohutri.github.io" },
  },
  {
    title: "Jappe",
    text: "Kyykkä is a Finnish sport where you throw a heavy wooden bat at small wooden blocks. Jappe is its Telegram bot: ask for results and rankings, let it predict the next game, or have the fixtures sent to your calendar.",
    made: "TypeScript, Jest, REST. 2022.",
    picture: "jappe.webp",
    alt: "A wooden bat scattering kyykkä blocks on lake ice at sunset",
    links: { Source: "https://github.com/hugohutri/kyykka-jappe" },
  },
  {
    id: "bluetooth",
    title: "Reading the room",
    text: "My bachelor’s thesis: sensing how busy a place is from the Bluetooth signals around it, without a single camera. Sensors pick up nearby devices, a Python backend turns them into crowd data, and the crowd appears in Minecraft as entities.",
    made: "Python, Linux, TypeScript. 2021.",
    picture: "bluetooth.webp",
    alt: "A crowd of blocky figures on a tiled floor that is blue where it is quiet and orange where it is busy",
    links: { Source: "https://github.com/hugohutri/bt-data-server" },
  },
  {
    title: "Ray Tracer",
    text: "Written from nothing in C++: no engine, no graphics library, every intersection test by hand. It took minutes per frame, so I threaded it until it didn’t.",
    made: "C++, multithreading, linear algebra. 2019.",
    picture: "raytracer.webp",
    alt: "Ray traced glossy spheres",
    links: { Source: "https://github.com/hugohutri/ray-tracer" },
  },
];
