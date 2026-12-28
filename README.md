# sontdle.com

Personal site for Son Le, CS and Math student at Kalamazoo College (Class of 2028), looking for a Summer 2027 software engineering internship. Work is laid out as a transit route map: four lines (Data, ML and vision, Software, Life), one station per thing I did. It also has a defect-detection game and an ELO ratings chart.

**Live:** [www.sontdle.com](https://www.sontdle.com)

## Stack

Next.js (App Router, static export), React 19, plain CSS with light and dark themes, self-hosted Barlow fonts. Deployed on Vercel.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to out/
npm run lint
```

## Where things are

- `lib/data.js`: all written content (experience, projects, skills)
- `lib/stations.js`: which station sits on which line
- `lib/elo.json`: per-team ELO going into each World Cup, from [worldcup-elo-poisson](https://github.com/CLAY3106/worldcup-elo-poisson)
- `components/`: the map, the detector, the chart, and the page

`vercel.json` sets the framework to Next.js, because the Vercel project was created for the earlier Vite version.
