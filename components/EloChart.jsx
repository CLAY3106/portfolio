"use client";

import { useEffect, useRef, useState } from "react";
import elo from "@/lib/elo.json";

const Y0 = 1460;
const Y1 = 1700;
const X0 = 1930;
const X1 = 2022;

const names = Object.keys(elo.teams);
const color = (n) => `var(--t-${n.toLowerCase()})`;
const CODE = { Brazil: "BRA", Germany: "GER", Argentina: "ARG", France: "FRA", Italy: "ITA", Spain: "ESP", England: "ENG", Netherlands: "NED" };

export default function EloChart() {
  const box = useRef(null);
  const [W, setW] = useState(640);
  const [team, setTeam] = useState("Brazil");
  const [step, setStep] = useState(elo.years.length - 1);
  const year = elo.years[step];
  const [playing, setPlaying] = useState(false);
  const [intro, setIntro] = useState("idle"); // idle (static), ready (hidden), go (drawing)
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Play through the tournaments, one World Cup at a time.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= elo.years.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 650);
    return () => clearInterval(id);
  }, [playing]);

  // Draw the lines once, the first time the chart scrolls into view.
  useEffect(() => {
    const el = box.current;
    if (!el || calm()) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setIntro("ready");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setIntro("go");
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Once the draw-in has played, switch its CSS off so re-ordering the lines never replays it.
  useEffect(() => {
    if (intro !== "go") return;
    const id = setTimeout(() => setIntro("done"), 2400);
    return () => clearTimeout(id);
  }, [intro]);

  const togglePlay = () => {
    if (playing) return setPlaying(false);
    if (step >= elo.years.length - 1) setStep(0);
    setPlaying(true);
  };

  // Draw at the real pixel width so the text never shrinks with the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = Math.round(Math.min(380, Math.max(250, W * 0.52)));
  const narrow = W < 480;
  const M = { l: 44, r: narrow ? 46 : 100, t: 14, b: 32 };
  const x = (yr) => M.l + ((yr - X0) / (X1 - X0)) * (W - M.l - M.r);
  const y = (r) => M.t + (1 - (r - Y0) / (Y1 - Y0)) * (H - M.t - M.b);

  const path = (name) =>
    elo.teams[name].map((p, i) => `${i ? "L" : "M"}${x(p.y).toFixed(1)},${y(p.r).toFixed(1)}`).join("");

  // Where each team stands going into the chosen World Cup.
  const standing = names
    .map((n) => ({ n, p: elo.teams[n].find((q) => q.y === year) }))
    .filter((s) => s.p)
    .sort((a, b) => b.p.r - a.p.r);
  const mine = standing.find((s) => s.n === team);
  const rank = mine ? standing.indexOf(mine) + 1 : null;

  const lastOf = (n) => elo.teams[n][elo.teams[n].length - 1];

  // End-of-line labels for every team, nudged apart so they never overlap.
  // All labels sit in one column at the right; a team whose line ended earlier gets a thin leader line.
  const labelX = x(X1) + 15;
  const labels = names
    .map((n) => ({ n, x: x(lastOf(n).y), y: y(lastOf(n).r) }))
    .sort((a, b) => a.y - b.y);
  labels.forEach((l, i) => {
    l.ly = i && l.y < labels[i - 1].ly + 15 ? labels[i - 1].ly + 15 : l.y;
  });

  const ordered = [...names.filter((n) => n !== team), team];

  return (
    <div style={{ "--tc": color(team) }}>
      <div className="team-chips" role="group" aria-label="Choose a team">
        {names.map((n) => (
          <button
            key={n}
            type="button"
            className="team-chip"
            style={{ "--tc": color(n) }}
            aria-pressed={n === team}
            onClick={() => setTeam(n)}
          >
            <i aria-hidden="true" />
            {n}
          </button>
        ))}
      </div>
      <div ref={box}>
      <svg className="chart" data-intro={intro} data-playing={playing ? "true" : "false"} width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart of ELO ratings going into each World Cup from 1930 to 2022 for ${names.length} teams. ${team} is highlighted.`}>
        {[1500, 1550, 1600, 1650].map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" strokeWidth="1" />
            <text x={M.l - 8} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {[1930, 1950, 1970, 1990, 2010].map((t) => (
          <text key={t} x={x(t)} y={H - 10} textAnchor="middle">{t}</text>
        ))}
        <line className="cursor" x1="0" x2="0" y1={M.t} y2={H - M.b} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 4" style={{ transform: `translateX(${x(year)}px)` }} />
        {ordered.map((n, i) => {
          const on = n === team;
          return (
            <g key={n}>
              {on && (
                <path className="ln halo" pathLength="1" d={path(n)} fill="none" stroke="var(--paper)" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" style={{ "--d": `${i * 0.08}s` }} />
              )}
              <path
                className={`ln ${on ? "pick" : "rest"}`}
                pathLength="1"
                d={path(n)}
                fill="none"
                stroke={color(n)}
                strokeLinejoin="round"
                strokeLinecap="round"
                style={{ "--d": `${i * 0.08}s` }}
              />
            </g>
          );
        })}
        {labels.map((l) => (
          <g key={l.n} className={`end-label ${l.n === team ? "pick" : "rest"}`}>
            {l.x < labelX - 12 && (
              <line x1={l.x} y1={l.y} x2={labelX - 3} y2={l.ly} stroke={color(l.n)} strokeWidth="1" strokeDasharray="2 3" />
            )}
            <circle cx={l.x} cy={l.y} r={l.n === team ? 5 : 3} fill={color(l.n)} />
            <text x={labelX} y={l.ly + 4} className={l.n === team ? "t-name" : undefined}>
              {narrow ? CODE[l.n] : l.n}
            </text>
          </g>
        ))}
        {mine && (
          <g className="dot" style={{ transform: `translate(${x(year)}px, ${y(mine.p.r)}px)` }}>
            <circle r="7" fill="var(--paper)" stroke={color(team)} strokeWidth="4" />
          </g>
        )}
      </svg>
      </div>
      <div className="scrub-row">
        <button type="button" className="btn play-btn" onClick={togglePlay} aria-pressed={playing}>
          <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            {playing ? <path d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z" /> : <path d="M5 3l12 7-12 7z" />}
          </svg>
          {playing ? "Pause" : "Play"}
        </button>
        <label className="sr-only" htmlFor="scrub">World Cup year</label>
        <input
          id="scrub"
          className="scrub"
          type="range"
          min="0"
          max={elo.years.length - 1}
          step="1"
          value={step}
          onChange={(e) => {
            setPlaying(false);
            setStep(Number(e.target.value));
          }}
          aria-valuetext={String(year)}
        />
      </div>
      <p className="readout" aria-live={playing ? "off" : "polite"}>
        <strong>{year}</strong>{" "}
        {mine
          ? `${team} went in at ${mine.p.r.toFixed(0)}, ${rank === 1 ? "the highest" : `number ${rank}`} of the ${standing.length} teams shown that year.`
          : `${team} did not play in ${year}. Drag the slider to another World Cup.`}
      </p>
      <div className="sr-only">
      <table>
        <caption>ELO rating going into each World Cup, by team</caption>
        <thead>
          <tr>
            <th>Team</th>
            {elo.years.map((yr) => <th key={yr}>{yr}</th>)}
          </tr>
        </thead>
        <tbody>
          {names.map((n) => (
            <tr key={n}>
              <th>{n}</th>
              {elo.years.map((yr) => {
                const p = elo.teams[n].find((q) => q.y === yr);
                return <td key={yr}>{p ? p.r.toFixed(0) : "did not play"}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
