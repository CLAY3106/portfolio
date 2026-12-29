"use client";

import { useRef, useState } from "react";
import { profile, experience, projects, skillGroups, about } from "@/lib/data";
import { lines, stations, offDuty } from "@/lib/stations";
import LineMap from "./LineMap";
import { TableArt, PitchArt, Rail } from "./Ambient";
import Detector from "./Detector";
import EloChart from "./EloChart";
import Lazy from "./Lazy";

const source = (id) =>
  experience.find((e) => e.id === id) || projects.find((p) => p.id === id) || (id === offDuty.id ? offDuty : null);

// Station order (the map) merged with the content behind each station.
const items = stations.map((st) => {
  const src = source(st.id);
  return { ...st, ...src, title: src.title || src.role, sub: src.org || "", tags: src.tags || [] };
});
const byId = Object.fromEntries(items.map((i) => [i.id, i]));
const lineName = Object.fromEntries(lines.map((l) => [l.id, l.name]));
const lineToken = Object.fromEntries(lines.map((l) => [l.id, l.token]));

// Which line colours a skill group on the page.
const groupLine = {
  Languages: null,
  "Web and backend": "software",
  "Data engineering": "data",
  "Machine learning and AI": "ml",
  "Computer vision": "ml",
  Infrastructure: "software",
};

const extraLinks = {
  research: [{ href: "#detector", label: "Try the detector" }],
  "world-cup": [{ href: "#ratings", label: "See the ratings chart" }],
};

const startHere = [
  {
    id: "fpt-m1",
    why: "Wrote 20 acceptance criteria a 15-engineer team built against, then audited the platform against ISO 27001 and OWASP.",
  },
  {
    id: "research",
    why: "98.4% defect recall, and an mAP I corrected from 0.68 to 0.38 after finding train/test leakage.",
  },
  {
    id: "lifeos",
    why: "Six modules built solo in 7 days: hybrid retrieval, deterministic scoring, an event-sourced audit trail.",
  },
];

const groups = [
  { title: "Experience", ids: experience.map((e) => e.id) },
  { title: "Projects", ids: projects.map((p) => p.id) },
  { title: "Off duty", ids: [offDuty.id] },
];

function Chevron() {
  return (
    <svg className="chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="M4 7l6 6 6-6" />
    </svg>
  );
}

export default function Site() {
  const [filter, setFilter] = useState(null);
  const [open, setOpen] = useState(() => new Set(["research"]));
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(false);
  const toastTimer = useRef(null);

  const matches = (item) => {
    if (!filter) return true;
    if (filter.type === "line") return item.lines.includes(filter.value);
    return item.tags.includes(filter.value);
  };
  const hitCount = items.filter(matches).length;
  const skillCount = (skill) => items.filter((i) => i.tags.includes(skill)).length;

  const scrollTo = (id) =>
    requestAnimationFrame(() => {
      const el = document.getElementById(`entry-${id}`);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });

  const openItem = (id, { scroll = true } = {}) => {
    setOpen((prev) => new Set(prev).add(id));
    setSelected(id);
    if (scroll) scrollTo(id);
  };

  const toggleRow = (item) => {
    if (!matches(item)) {
      setFilter(null);
      openItem(item.id, { scroll: false });
      return;
    }
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const pickLine = (id) =>
    setFilter((f) => (f?.type === "line" && f.value === id ? null : { type: "line", value: id }));

  const pickSkill = (skill) => {
    const same = filter?.type === "skill" && filter.value === skill;
    setFilter(same ? null : { type: "skill", value: skill });
    if (!same) document.getElementById("map")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
    setToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(false), 2200);
  };

  const filterLabel = filter
    ? filter.type === "line"
      ? `${lineName[filter.value]} line`
      : filter.value
    : null;

  return (
    <>
      <Rail />
      <header id="top" className="bar">
        <div className="wrap bar-in">
          <a className="brand" href="#top">Son Le</a>
          <nav className="nav" aria-label="Sections">
            <a href="#map">Map</a>
            <a href="#work">Work</a>
            <a href="#play">Play</a>
            <a href="#skills">Skills</a>
            <a href="#contact">Contact</a>
          </nav>
          <button
            type="button"
            className="theme-btn"
            aria-label="Switch between light and dark theme"
            onClick={() => {
              const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
              document.documentElement.dataset.theme = next;
              try {
                localStorage.setItem("theme", next);
              } catch {
                /* storage unavailable: the theme still changes for this visit */
              }
            }}
          >
            <svg className="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
            <svg className="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />
            </svg>
          </button>
        </div>
      </header>

      <main id="main">
        <div className="wrap">
          <section className="hero" aria-labelledby="name">
            <TableArt />
            <div>
              <h1 id="name">Son Le</h1>
              <p className="hero-line">I build data pipelines and ML systems, and I check my own numbers twice.</p>
              <p className="hero-proof">
                Wrote the acceptance criteria 15 engineers built against. Found and fixed leakage in my own research
                numbers.
              </p>
              <p className="hero-meta">
                CS and Math at Kalamazoo College, originally from Ha Tinh, Vietnam. Looking for a Summer 2027 software
                engineering internship, ML and AI welcome.
              </p>
              <div className="actions">
                <a className="btn btn-fill" href={`mailto:${profile.email}`}>Email me</a>
                <button type="button" className="btn" onClick={copyEmail}>Copy email</button>
                <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
                <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                <a className="btn" href="/resume.pdf" target="_blank" rel="noreferrer">Resume (PDF)</a>
              </div>
            </div>
            <div className="sign">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/headshot.jpg" alt="Portrait of Son Le" width="464" height="464" />
              <div className="sign-stripes" aria-hidden="true"><i /><i /><i /><i /></div>
            </div>
          </section>

          <section className="section start" id="start" aria-labelledby="start-h">
            <div className="section-head">
              <h2 id="start-h">Start here</h2>
              <p className="lede">Three things that show how I work. The full map is below.</p>
            </div>
            <ul className="start-list">
              {startHere.map((s) => (
                <li key={s.id}>
                  <button type="button" className="start-card" onClick={() => { setFilter(null); openItem(s.id); }}>
                    <span className="dots" aria-hidden="true">
                      {byId[s.id].lines.map((l) => (
                        <i key={l} style={{ "--lc": `var(${lineToken[l]})` }} />
                      ))}
                    </span>
                    <strong>{byId[s.id].title}</strong>
                    <span className="start-why">{s.why}</span>
                    <span className="start-go">Read the details</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="section" id="map" aria-labelledby="map-h">
            <div className="section-head">
              <h2 id="map-h">My work, as a route map</h2>
              <p className="lede">
                Four lines, one station per thing I did. A station on two lines belongs to both. Pick a line to filter,
                or a station to open it.
              </p>
            </div>
            <div className="legend" role="group" aria-label="Filter by line">
              {lines.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="chip-line"
                  aria-pressed={filter?.type === "line" && filter.value === l.id}
                  style={{ "--lc": `var(${l.token})` }}
                  onClick={() => pickLine(l.id)}
                >
                  <i aria-hidden="true" />
                  {l.name}
                </button>
              ))}
            </div>
            <div className="status" aria-live="polite">
              {filter ? (
                <>
                  <span>
                    Showing {hitCount} of {items.length} stations for {filterLabel}.
                  </span>
                  <a className="link-btn" href="#work">See them in the list</a>
                  <button type="button" className="link-btn" onClick={() => setFilter(null)}>Clear filter</button>
                </>
              ) : (
                <span>Earlier on the left or top, now at the other end.</span>
              )}
            </div>
            <LineMap items={items} filter={filter} selected={selected} matches={matches} onPick={(id) => openItem(id)} />
          </section>

          <section
            className="section"
            id="work"
            aria-labelledby="work-h"
            data-filtered={filter ? "true" : "false"}
            style={{ "--fc": filter?.type === "line" ? `var(${lineToken[filter.value]})` : "var(--ink)" }}
          >
            <div className="section-head">
              <h2 id="work-h">The same work, in words</h2>
              <p className="lede">Everything on the map, in text.</p>
            </div>
            {filter && (
              <div className="status status-work" aria-live="polite">
                <span>
                  Showing {hitCount} of {items.length} for {filterLabel}. The rest are folded up.
                </span>
                <button type="button" className="link-btn" onClick={() => setFilter(null)}>Clear filter</button>
              </div>
            )}
            {groups.map((g) => (
              <div key={g.title}>
                <h3 className="group-title">{g.title}</h3>
                <div>
                  {g.ids.map((id) => {
                    const item = byId[id];
                    const isOpen = open.has(id) && matches(item);
                    return (
                      <article
                        key={id}
                        id={`entry-${id}`}
                        className="entry"
                        data-open={isOpen}
                        data-match={matches(item) ? "yes" : "no"}
                      >
                        <h4 style={{ margin: 0 }}>
                          <button
                            type="button"
                            className="entry-head"
                            aria-expanded={isOpen}
                            aria-controls={`panel-${id}`}
                            onClick={() => toggleRow(item)}
                          >
                            <span className="entry-title">
                              {item.title}
                              <span className="dots" aria-hidden="true">
                                {item.lines.map((l) => (
                                  <i key={l} style={{ "--lc": `var(${lineToken[l]})` }} />
                                ))}
                              </span>
                              <span className="sr-only">
                                Lines: {item.lines.map((l) => lineName[l]).join(", ")}
                              </span>
                            </span>
                            <Chevron />
                            {item.sub && <span className="entry-org">{item.sub}</span>}
                            {item.dates && <span className="entry-when">{item.dates}</span>}
                            <span className="entry-sum">{item.summary}</span>
                          </button>
                        </h4>
                        <div className="panel" id={`panel-${id}`} hidden={!isOpen}>
                          {item.facts?.length > 0 && (
                            <ul className="facts">
                              {item.facts.map((f) => <li key={f} className="fact">{f}</li>)}
                            </ul>
                          )}
                          {item.description && <p style={{ marginBottom: "0.9rem" }}>{item.description}</p>}
                          <ul className="bullets">
                            {(item.bullets || item.highlights).map((b) => <li key={b}>{b}</li>)}
                          </ul>
                          {item.tags.length > 0 && (
                            <ul className="tags" aria-label="Skills used">
                              {item.tags.map((t) => (
                                <li key={t}>
                                  <button type="button" className="tag" onClick={() => pickSkill(t)}>{t}</button>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="panel-links">
                            {item.link && (
                              <a className="panel-link" href={item.link} target="_blank" rel="noreferrer">
                                {item.linkLabel}
                              </a>
                            )}
                            {(extraLinks[id] || []).map((l) => (
                              <a key={l.href} className="panel-link" href={l.href}>{l.label}</a>
                            ))}
                          </div>
                          {id === "world-cup" && !item.link && (
                            <p className="note" style={{ maxWidth: "none" }}>
                              Built with two teammates for CS486. I wrote the ELO rating system. Repo link coming once
                              the README is cleaned up.
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          <section className="section" id="play" aria-labelledby="play-h">
            <PitchArt />
            <div className="section-head">
              <h2 id="play-h">Things to poke at</h2>
              <p className="lede">The first two come from my own projects. The last two are for fun.</p>
            </div>
            <div className="play">
              <div className="toy" id="detector">
                <h3>Be the detector</h3>
                <p className="how">
                  Drag a box over each defect in this pipe. A box counts when it overlaps the real defect enough
                  (IoU of 0.40), the same test my research model is scored on.
                </p>
                <Detector />
              </div>
              <div className="toy" id="ratings">
                <h3>How my ELO model rates football teams</h3>
                <p className="how">
                  Rating going into each World Cup, from the ELO system I wrote for a team project. Everyone starts at
                  1500 and drifts back toward it between tournaments. Pick a team, then drag the slider.
                </p>
                <EloChart />
              </div>
            </div>
            <div className="play play-games">
              <div className="toy" id="pool">
                <h3>
                  Pool <span className="fun">just for fun</span>
                </h3>
                <p className="how">
                  Three games, on your own or against a bot. Drag back from the white ball and let go.
                </p>
                <Lazy game="pool" height="32.25rem" />
              </div>
              <div className="toy" id="penalties">
                <h3>
                  Penalty shootout <span className="fun">just for fun</span>
                </h3>
                <p className="how">
                  Pick two teams from my World Cup model. You shoot, then you keep goal, five kicks each. The ratings tilt the
                  keeper a little, but penalties stay close to a coin flip.
                </p>
                <Lazy game="penalties" height="34rem" />
              </div>
            </div>
          </section>

          <section className="section" id="skills" aria-labelledby="skills-h">
            <div className="section-head">
              <h2 id="skills-h">Skills</h2>
              <p className="lede">Pick a solid chip to see where it shows up on the map. Dashed ones are skills I use that have no entry above yet.</p>
            </div>
            <div className="skill-groups">
              {skillGroups.map((g) => (
                <div key={g.name}>
                  <h3>{g.name}</h3>
                  <ul className="skill-list">
                    {g.skills.map((s) => {
                      const n = skillCount(s);
                      const lc = groupLine[g.name] ? `var(${lineToken[groupLine[g.name]]})` : "var(--ink)";
                      return (
                        <li key={s}>
                          {n > 0 ? (
                            <button
                              type="button"
                              className="skill"
                              style={{ "--lc": lc }}
                              aria-pressed={filter?.type === "skill" && filter.value === s}
                              onClick={() => pickSkill(s)}
                            >
                              {s}
                            </button>
                          ) : (
                            <span className="skill" style={{ "--lc": lc }}>{s}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="section" id="about" aria-labelledby="about-h">
            <div className="section-head">
              <h2 id="about-h">About</h2>
            </div>
            <div className="about">
              {about.map((p) => <p key={p}>{p}</p>)}
            </div>
          </section>

          <section className="section" id="contact" aria-labelledby="contact-h">
            <div className="section-head">
              <h2 id="contact-h">Get in touch</h2>
              <p className="lede">I&apos;m looking for a Summer 2027 software engineering internship. Email is fastest.</p>
            </div>
            <div className="actions" style={{ marginTop: 0 }}>
              <a className="btn btn-fill" href={`mailto:${profile.email}`}>{profile.email}</a>
              <button type="button" className="btn" onClick={copyEmail}>Copy email</button>
              <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
              <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                <a className="btn" href="/resume.pdf" target="_blank" rel="noreferrer">Resume (PDF)</a>
            </div>
          </section>
        </div>
      </main>

      <footer className="wrap foot">
        <span>&copy; {new Date().getFullYear()} Son Le. Numbers checked twice.</span>
        <a href="#top">Back to top</a>
      </footer>
      <div className="toast" role="status" data-show={toast}>Email copied</div>
    </>
  );
}
