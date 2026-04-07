# Pomodoro Timer

Timer de produtividade baseado na técnica Pomodoro — foco, pausas curtas e pausas longas com transição automática.

## Features

- **Timer circular** com anel de progresso SVG animado
- **3 modos**: Foco (25min), Pausa Curta (5min), Pausa Longa (15min)
- **Alarme sonoro** sintetizado via Web Audio API (sem arquivos externos)
- **Auto-advance**: avança automaticamente para o próximo timer
- **Configurações**: durações, auto-start, intervalo para pausa longa
- **Persistência**: settings salvos no localStorage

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

Push para `main` dispara deploy automático via GitHub Actions → Docker (nginx) na porta **3070**.

```bash
docker compose up -d --build
```
