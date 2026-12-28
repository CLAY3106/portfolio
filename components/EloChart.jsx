"use client";

import { useEffect, useRef, useState } from "react";
import elo from "@/lib/elo.json";

const Y0 = 1460;
const Y1 = 1700;
const X0 = 1930;
const X1 = 2022;

const names = Object.keys(elo.teams);

export default function EloChart() {
  const box = useRef(null);
  const [W, setW] = useState(640);
  const [team, setTeam] = useState("Brazil");
  const [step, setStep] = useState(elo.years.length - 1);
  const year = elo.years[step];

  // Draw at the real pixel width so the text never shrinks with the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = Math.round(Math.min(380, Math.max(250, W * 0.52)));
  const M = { l: 44, r: W < 480 ? 64 : 84, t: 14, b: 32 };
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

  const ordered = [...names.filter((n) => n !== team), team];

  return (
    <div>
      <div className="team-chips" role="group" aria-label="Choose a team">
        {names.map((n) => (
          <button key={n} type="button" className="team-chip" aria-pressed={n === team} onClick={() => setTeam(n)}>
            {n}
          </button>
        ))}
      </div>
      <div ref={box}>
      <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart of ELO ratings going into each World Cup from 1930 to 2022 for ${names.length} teams. ${team} is highlighted.`}>
        {[1500, 1550, 1600, 1650].map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" strokeWidth="1" />
            <text x={M.l - 8} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {[1930, 1950, 1970, 1990, 2010].map((t) => (
          <text key={t} x={x(t)} y={H - 10} textAnchor="middle">{t}</text>
        ))}
        <line x1={x(year)} x2={x(year)} y1={M.t} y2={H - M.b} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 4" />
        {ordered.map((n) => (
          <path
            key={n}
            d={path(n)}
            fill="none"
            stroke={n === team ? "var(--l-life)" : "var(--rule-strong)"}
            strokeWidth={n === team ? 4 : 1.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {mine && <circle cx={x(year)} cy={y(mine.p.r)} r="7" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />}
        <text x={x(lastOf(team).y) + 9} y={y(lastOf(team).r) + 5} className="t-name">
          {team}
        </text>
      </svg>
      </div>
      <label className="sr-only" htmlFor="scrub">World Cup year</label>
      <input
        id="scrub"
        className="scrub"
        type="range"
        min="0"
        max={elo.years.length - 1}
        step="1"
        value={step}
        onChange={(e) => setStep(Number(e.target.value))}
        aria-valuetext={String(year)}
      />
      <p className="readout" aria-live="polite">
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
