export const profile = {
  name: "Son Le",
  email: "Son.LeDinhTruong316@outlook.com",
  github: "https://github.com/CLAY3106",
  linkedin: "https://linkedin.com/in/sonle3106",
};

export const experience = [
  {
    id: "fpt-m1",
    role: "AI Developer Intern, M1 Platform",
    org: "FPT IS Company Limited",
    dates: "Jul 2026 – Sep 2026",
    summary:
      "Acceptance criteria, code review, and a security audit for a cloud platform built with AI agents.",
    facts: [
      "20 acceptance criteria authored",
      "15-engineer team built against them",
      "8 AI-platform use cases analyzed",
    ],
    bullets: [
      "Wrote 20 Given/When/Then acceptance criteria covering security, performance, and data limits that a 15-engineer team built features against",
      "Conducted code reviews across a multi-service TypeScript monorepo built with Claude Code, tracing frontend/backend mismatches (separate agents, no cross-check) to root cause and sending the team review comments",
      "Analyzed 8 candidate AI-platform use cases and developed full specifications for the gaps found, defining actors, flows, permissions, and acceptance criteria",
      "Audited the platform against ISO 27001, SOC 2 Type II, and OWASP API Top 10, compiling the gaps into a report for the security team",
    ],
    topics: ["backend"],
    tags: ["Claude Code", "TypeScript"],
  },
  {
    id: "research",
    role: "Undergraduate Researcher, Computer Vision",
    org: "Kalamazoo College, with Dr. Tasnim Gharaibeh (remote)",
    dates: "Aug 2026 – Present",
    link: "https://career.kzoo.edu/2026/10/08/what-research-taught-me-that-a-classroom-couldnt/",
    linkLabel: "Read the K College feature",
    summary:
      "A two-layer YOLO26 cascade for pipeline defect detection, and the work of catching my own bad numbers.",
    facts: [
      "~990 distinct photos behind 2,230 images",
      "98.4% defect recall at the gate (180/183)",
      "mAP@50 of 0.68 was really 0.38",
    ],
    bullets: [
      "Built the recall-first YOLO26 gate of a two-layer defect cascade on 2,230 images, passing 98.4% of defect images (180/183) while filtering out 28 of 37 healthy ones (a small healthy sample, so treated as preliminary). Layer 2 and end-to-end evaluation are in progress",
      "Traced an mAP@50 inflation from 0.38 to 0.68 to train/test leakage: perceptual hashing and ResNet-50 embeddings showed 70% of test images had a near-copy in training, and the 2,230 images held only about 990 distinct photos. Re-split with union-find and report corrected numbers only",
      "Exposed shortcut learning in a 99%-recall classifier by erasing defects and pasting them onto healthy images: it keyed on the source dataset (0.84 AUC), so it was replaced by a box detector that passed the same test. Paper in preparation for IEEE RPIC 2027",
    ],
    topics: ["vision"],
    tags: [
      "YOLO26",
      "Object Detection",
      "mAP / Precision / Recall",
      "Dataset Validation",
      "Google Colab",
    ],
  },
  {
    id: "possible",
    role: "Fellow, GLCA Career Accelerator (Cohort 20)",
    org: "Possible (remote)",
    dates: "Jun 2026 – Jul 2026",
    summary:
      "One of 60 students nominated by faculty into a remote tech career program.",
    facts: ["1 of 60 students nominated", "25+ hours with professionals"],
    bullets: [
      "One of 60 students nominated by faculty and accepted into Cohort 20 of the GLCA Career Accelerator, a tech career development program run by Possible",
      "Spent 25+ hours in sessions with professionals across engineering, product, data, and operations, getting a clearer picture of how those functions work together inside a tech company",
    ],
    topics: [],
    tags: [],
  },
  {
    id: "fpt-2025",
    role: "Software Engineering Intern",
    org: "FPT IS Company Limited",
    dates: "Jul 2025 – Sep 2025",
    summary:
      "Containerized ETL pipelines and a Hive/HDFS to PostgreSQL migration that made queries 3× faster.",
    facts: [
      "3× faster queries",
      "1.2M records processed weekly",
      "80% fewer duplicates",
    ],
    bullets: [
      "Automated weekly ingestion of 1.2M records into production backend services with containerized ETL pipelines in Python, Spark, Airflow, and Docker",
      "Cut query latency 3× by migrating Hive/HDFS datasets to PostgreSQL with a redesigned schema and indexes",
      "Reduced duplicate records 80% and failure recovery time 40% with idempotent reruns and rule-based de-duplication",
    ],
    topics: ["backend", "data"],
    tags: [
      "Python",
      "Apache Airflow",
      "Apache Spark",
      "Docker",
      "PostgreSQL",
      "SQL",
      "Hive",
      "HDFS",
      "ETL Pipelines",
    ],
  },
  {
    id: "ta",
    role: "Teaching Assistant",
    org: "Dept. of Computer Science & Mathematics, Kalamazoo College",
    dates: "Sep 2025 – Present",
    summary:
      "Written feedback on 80+ submissions a week in Java and Python courses.",
    facts: [],
    bullets: [
      "Evaluates 80+ student submissions weekly with targeted written feedback across OOP (Java) and Algorithms (Python, Java) coursework for ~60–80 students per term",
      "Collaborates with faculty to calibrate rubrics; identifies recurring error patterns across cohorts and surfaces conceptual gaps to instructors, informing in-class interventions on core CS concepts",
    ],
    topics: [],
    tags: ["Java", "Python"],
  },
  {
    id: "tutor",
    role: "Peer Tutor",
    org: "Collaboration Center, Kalamazoo College",
    dates: "Sep 2025 – Present",
    summary: "25+ weekly tutoring appointments across CS coursework.",
    facts: [],
    bullets: [
      "Conducts structured debugging and algorithm design sessions for groups of up to 20 students, building reusable frameworks for complexity analysis and data structure problem-solving",
      "Maintains 25+ weekly tutoring appointments spanning introductory to advanced CS coursework including data structures, OOP, and algorithm design",
    ],
    topics: [],
    tags: [],
  },
  {
    id: "steam",
    role: "Co-Founder & Program Director",
    org: "The STEAM Project",
    dates: "Apr 2022 – Present",
    summary:
      "Co-founded a four-year STEM camp for 120+ middle schoolers in Ha Tinh, Vietnam.",
    facts: ["120+ students", "30 volunteers", "$1,500 raised in 2025"],
    bullets: [
      "Co-founded a student-run STEM camp serving 120+ middle schoolers in Ha Tinh, Vietnam; led a 30-member volunteer team across a 4-year program lifecycle",
      "Owned end-to-end program design: curriculum development (Scratch programming, science experiments, engineering challenges, hackathons), team recruitment, and fundraising ($1,500 raised in 2025)",
      "Now serving as an alumni advisor, supporting current organizers with curriculum planning, onboarding, and fundraising strategy",
    ],
    topics: [],
    tags: [],
  },
];

export const projects = [
  {
    id: "lifeos",
    title: "LifeOS",
    summary:
      "A productivity app for academics, job search, workouts, and finance, with a daily AI briefing.",
    description:
      "Full-stack productivity app spanning academics, job search, workouts, and finance, with a daily AI briefing, built solo on FastAPI, Next.js, and PostgreSQL.",
    highlights: [
      "Six modules (academics, job search, workouts, finance, activity log, daily AI briefing) shipped solo in 7 days, with a REST API, JWT auth, Alembic migrations, and GitHub Actions CI/CD",
      "Hybrid retrieval: vector similarity plus BM25-style PostgreSQL keyword search, fused with Reciprocal Rank Fusion, grounds the Claude Haiku briefings in real data",
      "Deterministic 0-100 priority scoring runs before the LLM and powers the briefing on its own if Claude is unavailable",
      "Event-sourced audit trail for job-status changes, and a 50/30/20 envelope budget engine",
      "Solved cross-origin cookie issues with Vercel reverse-proxy rewrites",
    ],
    link: "https://lifeos-lac.vercel.app",
    linkLabel: "Open the live app",
    topics: ["backend"],
    tags: [
      "Python",
      "TypeScript",
      "FastAPI",
      "Next.js",
      "React",
      "REST APIs",
      "SQLAlchemy",
      "Alembic",
      "Pydantic",
      "PostgreSQL",
      "RAG / Hybrid Retrieval",
      "Claude API",
      "JWT Auth",
      "Docker",
      "GitHub Actions CI/CD",
      "Vercel",
      "Render",
    ],
  },
  {
    id: "world-cup",
    title: "World Cup Match Prediction (ELO + Poisson)",
    summary:
      "A CS486 team project that rates national teams with ELO and predicts match goals with Poisson models.",
    description:
      "Team project (three students) that predicts World Cup match outcomes from 1930 to 2022 data. ELO ratings feed Poisson and Double Poisson goal models, which are converted into win, draw, and loss probabilities. I built the ELO rating system, its tuner, and the Poisson and Double Poisson models.",
    highlights: [
      "Built the ELO rating system: stage weights, margin of victory, and yearly decay toward the baseline",
      "Grid-searched 256 ELO settings, scoring each by Poisson deviance on the newest 25% of matches; the best setting beat the defaults by only about 1%",
      "Replaced a scoring-rate feature that was really a career average including future matches with a prior-matches-only version. Test deviance on home goals moved from 1.21 to 1.32, the honest number, against 1.54 for a no-model baseline",
      "Double Poisson did not beat plain Poisson on this data (1.43 vs 1.32 on home goals), so I kept the simpler model",
    ],
    link: "https://github.com/CLAY3106/worldcup-elo-poisson",
    linkLabel: "View my part of the repo",
    topics: [],
    tags: ["Python", "scikit-learn", "Pandas", "Poisson Regression", "ELO"],
  },
  {
    id: "football-pipeline",
    title: "football-pipeline",
    summary:
      "A containerized pipeline that ingests football match data and validates it before storing.",
    description:
      "Containerized data pipeline for ingesting and storing structured football match data with automated validation.",
    highlights: [
      "Relational schema design with integrity constraints",
      "Automated ingestion and validation workflow",
      "Consistent data transformations",
    ],
    link: "https://github.com/CLAY3106/football-pipeline",
    linkLabel: "View the repository",
    topics: ["backend", "data"],
    tags: ["Python", "Docker", "PostgreSQL", "SQL", "ETL Pipelines"],
  },
];

export const skillGroups = [
  {
    name: "Languages",
    skills: ["Python", "Java", "SQL", "TypeScript", "JavaScript"],
  },
  {
    name: "Web and backend",
    skills: [
      "FastAPI",
      "REST APIs",
      "JWT Auth",
      "Node.js",
      "Next.js",
      "React",
      "SQLAlchemy",
      "Alembic",
      "Pydantic",
      "RAG / Hybrid Retrieval",
      "Claude API",
    ],
  },
  {
    name: "Data engineering",
    skills: [
      "Apache Spark",
      "Apache Airflow",
      "PostgreSQL",
      "Hive",
      "HDFS",
      "ETL Pipelines",
    ],
  },
  {
    name: "Machine learning and AI",
    skills: [
      "scikit-learn",
      "Pandas",
      "Feature Engineering",
      "Cross-Validation",
      "Claude Code",
    ],
  },
  {
    name: "Computer vision",
    skills: [
      "YOLO26",
      "Object Detection",
      "mAP / Precision / Recall",
      "Dataset Validation",
      "Google Colab",
    ],
  },
  {
    name: "Infrastructure",
    skills: [
      "Docker",
      "GitHub Actions CI/CD",
      "GitLab CI",
      "AWS",
      "Vercel",
      "Render",
      "Linux",
      "Git",
    ],
  },
];

export const about = [
  "I'm a junior at Kalamazoo College studying Computer Science and Mathematics, originally from Ha Tinh, Vietnam. I like software that holds up at scale, from full-stack apps to production data pipelines, and I check my results before I trust them.",
  "Outside code I follow football analytics (Barcelona, and Messi over Ronaldo) and think about probability and long-term planning.",
];
