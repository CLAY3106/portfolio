"use client";

import { lines } from "@/lib/stations";

// The map is a CSS grid. Narrow screens run it top to bottom, wide screens
// left to right; the same --c (stop), --r0 (first line) and --span vars drive both.
export default function LineMap({ items, filter, selected, matches, onPick }) {
  const lineIndex = Object.fromEntries(lines.map((l, i) => [l.id, i]));
  const filterLine = filter?.type === "line" ? filter.value : null;

  return (
    <div className="map-card">
      <ol className="map" style={{ "--n": items.length }} aria-label="Route map of my work">
        {lines.map((line, i) => (
          <li
            key={line.id}
            className="track"
            aria-hidden="true"
            data-dim={filterLine && filterLine !== line.id ? "true" : undefined}
            style={{ "--k": i + 1, "--lc": `var(${line.token})` }}
          >
            {i === 0 && <span className="train" />}
          </li>
        ))}
        {items.map((item, i) => {
          const rows = item.lines.map((id) => lineIndex[id]);
          const r0 = Math.min(...rows) + 1;
          const span = Math.max(...rows) - Math.min(...rows) + 1;
          const names = item.lines.map((id) => lines[lineIndex[id]].name).join(" and ");
          const dim = !matches(item);
          return (
            <li
              key={item.id}
              className="stn"
              data-selected={selected === item.id ? "true" : undefined}
              data-dim={dim ? "true" : undefined}
              style={{ "--c": i + 1, "--r0": r0, "--span": span }}
            >
              <button
                type="button"
                className="stn-pill"
                aria-label={`${item.stop}, ${item.when}. ${names} line. Open details.`}
                aria-current={selected === item.id ? "true" : undefined}
                onClick={() => onPick(item.id)}
              />
              <span className="stn-name" aria-hidden="true" onClick={() => onPick(item.id)}>
                <b>{item.stop}</b>
                <small>{item.when}</small>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
