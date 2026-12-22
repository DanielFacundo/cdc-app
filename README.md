# Cute Doggy Counter App 🐕

A mobile journal for logging the dogs you meet: who they are, what breed, and every time you've run into them.

Built with **React Native (Expo)** on the front end and a **TypeScript + Express + MongoDB** API on the back end.

![CI](https://github.com/DanielFacundo/cdc-app/actions/workflows/ci.yml/badge.svg)

<p align="center">
  <img src="docs/screenshots/dog-list.jpg" width="250" alt="Dog list" />
  <img src="docs/screenshots/dog-detail.jpg" width="250" alt="Dog detail" />
  <img src="docs/screenshots/add-dog.jpg" width="250" alt="Add dog form" />
</p>

## Features

- Log dogs with name, breed, and notes
- Record encounters (date, location, notes) and see each dog's history
- See a few random dogs in the Quick Pals section
- Light and dark themes
- Clear loading, error, and timeout states when the API is unreachable

<table align="center">
  <tr>
    <th>Light mode</th>
    <th>Dark mode</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dog-list-light.jpg" width="180" alt="Dog list in light mode" /></td>
    <td><img src="docs/screenshots/dog-list.jpg" width="180" alt="Dog list in dark mode" /></td>
  </tr>
</table>

## Tech stack

| Layer      | Tools                                                                          |
| ---------- | ------------------------------------------------------------------------------ |
| Mobile app | React Native, Expo (SDK 58), Expo Router, TypeScript                           |
| UI         | NativeWind (Tailwind CSS), React Native Reusables (shadcn/ui for React Native) |
| API        | Node.js 24, Express 5, TypeScript, zod                                         |
| Database   | MongoDB Atlas, Mongoose                                                        |
| Testing    | Vitest, Supertest, mongodb-memory-server                                       |
| CI         | GitHub Actions (typecheck, lint, test, build on every PR)                      |

## Architecture

```mermaid
flowchart LR
  A[Expo app<br/>React Native] -- HTTP / JSON --> B[Express API<br/>TypeScript]
  B -- Mongoose --> C[(MongoDB Atlas)]
```

The app and API live in one repo but are separate projects. They only talk over HTTP, so no server code or database credentials end up in the mobile bundle.

```
cdc-app/
├── src/
│   ├── app/              # Screens (Expo Router file-based routes)
│   ├── components/ui/    # Reusables components (Button, Card, Input, Text)
│   ├── context/          # DogsContext: app state + API calls
│   ├── lib/              # API client, theme, utils
│   └── types/            # Shared TypeScript types
├── api/
│   ├── src/
│   │   ├── app.ts        # Express app (imported by tests)
│   │   ├── server.ts     # Connects to MongoDB and starts listening
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # Route handlers + zod validation
│   │   └── middleware/   # Central error handler
│   └── tests/            # Integration tests (mirror src/)
└── .github/workflows/    # CI
```

## API

| Method | Route                  | Description                               |
| ------ | ---------------------- | ----------------------------------------- |
| GET    | `/health`              | Health check                              |
| GET    | `/dogs`                | List all dogs                             |
| GET    | `/dogs/:id`            | Get one dog                               |
| POST   | `/dogs`                | Create a dog (optionally with encounters) |
| PATCH  | `/dogs/:id`            | Update name, breed, or notes              |
| DELETE | `/dogs/:id`            | Delete a dog                              |
| POST   | `/dogs/:id/encounters` | Add an encounter to a dog                 |

Errors return a consistent shape: `400` for invalid input (with field-level `issues`), malformed JSON, or invalid IDs; `404` for missing dogs; `500` for anything unexpected.

All `/dogs` routes require an `Authorization: Bearer <token>` header. Obtain a token from `POST /auth/google`; each signed-in user can only see and change their own dogs.

## Design decisions

**Encounters are embedded in the dog document.** Encounters are always read together with their dog and don't grow without bound, so embedding avoids a second collection and a join-like lookup. Adding one uses `$push`, which appends without rewriting the dog.

**Validation with zod and a central error handler.** Each route validates its request body with a zod schema, which also provides the TypeScript type. Errors are thrown, not handled per route, and one error middleware maps them to status codes. Express 5 forwards errors from async handlers automatically.

**`app.ts` is separate from `server.ts`.** Tests import the Express app directly and send requests with Supertest, without starting a server or touching the real database.

**Integration tests run against an in-memory MongoDB.** `mongodb-memory-server` starts a throwaway database per test run, and collections are cleared before each test so tests stay independent. Tests check the database directly (not just the response) to catch bugs such as a PATCH that wipes other fields or a DELETE that removes too much.

**The app's state lives in a React Context.** Screens call `addDog`, `addEncounter`, and so on without knowing how data is stored. That made it possible to build the UI against mock data first and later swap in the API without changing the screens.

**Requests time out after 10 seconds.** If the API is unreachable, the app shows a clear error instead of hanging.

## Running locally

**Prerequisites:** Node.js 24, a MongoDB Atlas cluster (the free tier works), and the Expo Go app on your phone.

### 1. API

Create a MongoDB Atlas database user, allow your development machine's IP in Network Access, and copy the cluster connection string. Replace the placeholders below; URL-encode any special characters in the password.

```bash
cd api
npm install
```

Create `api/.env`:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cdc
PORT=3000
GOOGLE_CLIENT_IDS=<comma-separated Google OAuth client IDs>
JWT_SECRET=<random secret>
JWT_EXPIRES_IN=7d
```

Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```bash
npm run dev
```

Check that it's running: `http://localhost:3000/health`

### 2. App

From the repo root:

```bash
npm install
```

Create `.env` at the repo root (or copy `.env.example`). For Expo Go on a physical phone, replace `localhost` with your computer's LAN IP; `localhost` on the phone refers to the phone itself.

```
EXPO_PUBLIC_API_URL=http://<your-lan-ip>:3000
```

```bash
npx expo start
```

Scan the QR code with Expo Go. Your phone and computer need to be on the same Wi-Fi network.

## Tests

Run the app checks from the repo root:

```bash
npx expo lint
npx tsc --noEmit
```

Run the API checks from `api/`:

```bash
cd api
npx tsc --noEmit
npm test
npm run build
```

The API test suite covers every route's success path plus its 400 and 404 cases. CI runs typecheck, lint, tests, and build on every pull request.

## Roadmap

- [ ] Deploy the API so the app works without a local server
- [ ] User accounts and authentication
- [ ] Dog photos (cloud storage with presigned uploads)

## License

MIT. See [LICENSE](LICENSE).
