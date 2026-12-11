# Copilot instructions

## Project layout

- Expo app at the repo root (src/), Express API in api/
- The app and API talk only over HTTP; never import api/ code into the app

## App conventions

- Expo + Expo Router, TypeScript, functional components
- Use StyleSheet, no UI libraries for now
- Data shape lives in types/dog.ts; don't change it without asking

## API conventions

- Express + TypeScript, Mongoose for MongoDB
- Config comes from api/.env (MONGODB_URI, PORT); never hardcode secrets
- Mongoose models in api/src/models, routes in api/src/routes

## General

- Keep changes minimal and scoped to the request

## Out-of-scope issues

- Do not fix problems outside the scope of the current request.
- Instead, append each one to TODO.md as a checklist item:
  `- [ ] <file/area>: <short description of the issue> (found while: <task>)`
- In files you are already editing for the task, you may add a
  `// TODO: <description>` comment next to the relevant code instead.
- Mention any new TODO items in your final summary.
