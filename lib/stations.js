// The map. Each line is an area of work; each station is something I did.
// A station on two lines is an interchange: the work belongs to both.
// Order runs left to right, earlier to now (project dates are approximate).

export const lines = [
  { id: "data", name: "Data", token: "--l-data" },
  { id: "ml", name: "ML and vision", token: "--l-ml" },
  { id: "software", name: "Software", token: "--l-soft" },
  { id: "life", name: "Life", token: "--l-life" },
];

export const stations = [
  { id: "steam", stop: "STEAM Project", when: "2022", lines: ["life"] },
  { id: "fpt-2025", stop: "FPT ETL", when: "Jul 2025", lines: ["data"] },
  { id: "ta", stop: "Teaching", when: "Sep 2025", lines: ["software"] },
  { id: "tutor", stop: "Tutoring", when: "Sep 2025", lines: ["software"] },
  { id: "football-pipeline", stop: "Pipeline", when: "Project", lines: ["data"] },
  { id: "world-cup", stop: "World Cup", when: "Project", lines: ["data", "ml"] },
  { id: "lifeos", stop: "LifeOS", when: "Project", lines: ["ml", "software"] },
  { id: "possible", stop: "Possible", when: "Jun 2026", lines: ["life"] },
  { id: "fpt-m1", stop: "FPT M1", when: "Jul 2026", lines: ["ml", "software"] },
  { id: "research", stop: "Research", when: "Aug 2026", lines: ["ml"] },
  { id: "offduty", stop: "Off duty", when: "Always", lines: ["life"] },
];

// The one entry that is not work. Kept to what is true and public.
export const offDuty = {
  id: "offduty",
  role: "Off duty",
  org: "Ha Tinh, Vietnam, and wherever I am studying",
  dates: "Always on",
  summary: "Football, pool, and the town I grew up in.",
  facts: [],
  bullets: [
    "Football, mostly. I follow it closely (Barcelona, and Messi over Ronaldo) and enjoy the analytics side, which is why two of my projects use football data.",
    "Pool and billiards, for fun.",
    "Ha Tinh is where I grew up, and where The STEAM Project runs its camp.",
  ],
  tags: [],
};
