# Pomodoro Timer

Productivity timer based on the Pomodoro technique — focus sessions, short breaks and long breaks with automatic transitions.

## Features

- **Circular timer** with animated SVG progress ring
- **3 modes**: Focus (25min), Short Break (5min), Long Break (15min)
- **Sound alarm** synthesized via Web Audio API (no external files)
- **Auto-advance**: automatically moves to the next timer
- **Settings**: durations, auto-start, long break interval
- **Persistence**: settings saved to localStorage

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4

## Dev

```bash
npm install
npm run dev       # http://localhost:3070
```

## Deploy

Push to `main` triggers automatic deploy via GitHub Actions → Docker (nginx) on port **3070**.

```bash
docker compose up -d --build
```
