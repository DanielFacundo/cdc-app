# Cute Dog Counter App 🐕

A mobile journal for logging the dogs you meet: who they are, what breed, and every time you've run into them.

Built with **React Native (Expo)** on the front end and a **TypeScript + Express + MongoDB** API on the back end, with **Google sign-in** and per-user journals.

![CI](https://github.com/DanielFacundo/cdc-app/actions/workflows/ci.yml/badge.svg)

<p align="center">
  <img src="docs/screenshots/dog-list.jpg" width="250" alt="Dog list" />
  <img src="docs/screenshots/dog-detail.jpg" width="250" alt="Dog detail" />
  <img src="docs/screenshots/add-dog.jpg" width="250" alt="Add dog form" />
</p>

## Features

- Sign in with Google; each user has their own private dog journal
- A total dog-encounter counter with progress toward the next milestone
- Friendship levels and progress for each dog, based on encounter counts
- Your dogs are sorted by most recently seen
- Bottom tabs for Dogs, Breeds, and Community; dog creation and detail screens open outside the tabs
- Per-dog "Share publicly" setting, off by default; sharing exposes only the dog's name, breed, and last-seen date
- Community screen with dogs others have shared, newest first, with pull to refresh and load more
- Optional dog photos uploaded directly to Cloudinary and shown in the journal and Community feed when sharing is enabled
- Breed picker with optional breed selection and a collection tracking breeds discovered
- Log dogs with name, breed, and notes
- Record encounters (date, location, notes) and see each dog's history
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
| Mobile app | React Native, Expo (SDK 58), Expo Router, Expo Image, Image Picker, Image Manipulator, expo-file-system, TypeScript |
| UI         | NativeWind (Tailwind CSS), React Native Reusables (shadcn/ui for React Native) |
| Auth       | Google Sign-In, JWT (jsonwebtoken), google-auth-library, expo-secure-store     |
| API        | Node.js 24, Express 5, TypeScript, zod, Cloudinary signed uploads              |
| Database   | MongoDB Atlas, Mongoose                                                        |
| Testing    | Vitest, Supertest, mongodb-memory-server                                       |
| CI / build | GitHub Actions (typecheck, lint, test, build on every PR), EAS Build           |

## Architecture

```mermaid
flowchart LR
  G[Google Sign-In] -- ID token --> A
  A[Expo app<br/>React Native] -- HTTP / JSON + Bearer JWT --> B[Express API<br/>TypeScript]
  B -- verify ID token --> G
  B -- Mongoose --> C[(MongoDB Atlas)]
```

The app and API live in one repo but are separate projects. They only talk over HTTP, so no server code or database credentials end up in the mobile bundle.
Expo Router protects the sign-in and signed-in routes in the root stack. Signed-in users land on the Dogs tab; Breeds and Community are sibling tabs, while dog creation and detail screens are pushed above the tabs.

```
cdc-app/
├── src/
│   ├── app/              # Expo Router routes, including protected sign-in and dog screens
│   │   ├── (tabs)/       # Signed-in Dogs, Breeds, and Community bottom tabs
│   │   └── dog/          # Dog creation and detail screens outside the tab bar
│   ├── components/ui/    # Reusables components (Button, Card, Input, Text)
│   ├── context/          # AuthContext (session) and DogsContext (app state + API calls)
│   ├── lib/              # API client, token storage, theme, utils
│   └── types/            # Shared TypeScript types
├── api/
│   ├── src/
│   │   ├── app.ts        # Express app (imported by tests)
│   │   ├── server.ts     # Connects to MongoDB and starts listening
│   │   ├── auth/         # Google ID token verification, JWT helpers
│   │   ├── models/       # Mongoose models (User, Dog)
│   │   ├── routes/       # Route handlers + zod validation
│   │   └── middleware/   # requireAuth, central error handler
│   └── tests/            # Integration tests (mirror src/)
└── .github/workflows/    # CI
```

## API

| Method | Route                  | Auth | Description                                     |
| ------ | ---------------------- | ---- | ----------------------------------------------- |
| GET    | `/health`              |      | Health check                                    |
| POST   | `/auth/google`         |      | Exchange a Google ID token for an API JWT       |
| GET    | `/auth/me`             | ✓    | Get the signed-in user                          |
| GET    | `/breeds`              | ✓    | Get the breed catalog and mixed/unknown option  |
| GET    | `/me/stats`            | ✓    | Get encounter, dog, breed, and milestone totals |
| GET    | `/me/collection`       | ✓    | Get breed discovery progress                    |
| GET    | `/dogs`                | ✓    | List your dogs                                  |
| GET    | `/dogs/recent`         | ✓    | Paginated feed of recently seen public dogs     |
| GET    | `/dogs/:id`            | ✓    | Get one of your dogs                            |
| POST   | `/dogs/:id/photo/signature` | ✓ | Get signed Cloudinary upload fields             |
| PUT    | `/dogs/:id/photo`      | ✓    | Save a verified Cloudinary photo                |
| DELETE | `/dogs/:id/photo`      | ✓    | Remove a dog's photo                            |
| POST   | `/dogs`                | ✓    | Create a dog (optionally with encounters)       |
| PATCH  | `/dogs/:id`            | ✓    | Update dog details or sharing                   |
| DELETE | `/dogs/:id`            | ✓    | Delete a dog                                    |
| POST   | `/dogs/:id/encounters` | ✓    | Add an encounter to a dog                       |

Authenticated routes need an `Authorization: Bearer <token>` header with a token from `POST /auth/google`.
Create and update dogs with `breedIds`: one or two catalog ids, or `mixed-unknown` by itself. Dog responses include `breeds: [{ id, name }]`. Dogs are private by default. Set `isPublic` to `true` when creating or updating a dog to include it in `/dogs/recent`; the feed exposes only the dog's name, breeds, last-seen date, encounter count, and owner's first name.
Dog photos upload directly from the app to Cloudinary with a short-lived signature from the API. Image bytes never pass through the API, and the Cloudinary API secret remains server-side.

Errors return a consistent shape: `400` for invalid input (with field-level `issues`), malformed JSON, or invalid IDs; `401` for a missing, invalid, or expired token; `404` for missing dogs (including another user's dogs); `500` for anything unexpected.

## Design decisions

**Google proves identity once; the API issues its own token.** The app gets a Google ID token and sends it to `POST /auth/google`. The API verifies its signature, expiry, and audience with `google-auth-library`, creates or updates the user, and returns its own short-lived JWT. After sign-in, the API never depends on Google for each request.

**Users are matched by Google's account ID, not email.** `googleId` (Google's `sub` claim) is unique and permanent; emails can change. A unique index guarantees one user per Google account.

**Every dog query is scoped to its owner.** `requireAuth` sets the user ID from the token, and every query filters by `owner`. Another user's dog returns `404`, not `403`, so the API doesn't reveal that it exists. `owner` always comes from the token and can't be set through the request body.

**Tokens are stored in the device's secure storage.** The app keeps the JWT in `expo-secure-store` (Android Keystore / iOS Keychain), not plain storage, and any `401` from the API signs the user out.

**Encounters are embedded in the dog document.** Encounters are always read together with their dog and don't grow without bound, so embedding avoids a second collection and a join-like lookup. Adding one uses `$push`, which appends without rewriting the dog.

**Breeds come from a fixed catalog.** Stable breed ids make collection totals consistent and prevent free-text variants such as "lab" and "Labrador" from being counted as different breeds.

**Friendship levels are derived from encounter counts.** Dogs reach New Friend, Familiar Face, Acquaintance, Pal, Buddy, Good Buddy, Close Friend, Best Bud, Soulmate, and Family at 1, 2, 4, 7, 10, 15, 20, 35, 50, and 100 encounters; level and progress are computed, never stored.

**Stats are aggregated from current dog records per request.** They are not stored as counters, so totals stay accurate when dogs or encounters are edited or deleted.

**`lastSeenAt` is denormalized for the public feed.** It is updated when encounters are created or replaced, allowing the public feed to sort and paginate efficiently without sorting each dog's embedded encounter array.

**Validation with zod and a central error handler.** Each route validates its request body with a zod schema, which also provides the TypeScript type. Errors are thrown, not handled per route, and one error middleware maps them to status codes. Express 5 forwards errors from async handlers automatically.

**`app.ts` is separate from `server.ts`.** Tests import the Express app directly and send requests with Supertest, without starting a server or touching the real database.

**Integration tests run against an in-memory MongoDB.** `mongodb-memory-server` starts a throwaway database per test run, and collections are cleared before each test so tests stay independent. Tests check the database directly (not just the response) to catch bugs such as a PATCH that wipes other fields or a DELETE that removes too much. Google verification is mocked, and tests confirm one user can't read or change another user's dogs.

**The app's state lives in React Context.** Screens call `addDog`, `addEncounter`, and so on without knowing how data is stored. That made it possible to build the UI against mock data first and later swap in the API without changing the screens.

**Requests time out after 10 seconds.** If the API is unreachable, the app shows a clear error instead of hanging.

## Running locally

**Prerequisites:** Node.js 24, a MongoDB Atlas cluster (the free tier works), a Google Cloud project, a free Expo account, and an Android phone. Google Sign-In uses native code, so the app runs as an EAS **development build**, not in Expo Go.

### 1. Google Cloud

In the [Google Cloud Console](https://console.cloud.google.com/):

1. Create a project and configure the OAuth consent screen (External). While the app is in Testing, add your Google account as a test user or publish the app.
2. Create an **Android** OAuth client with the app's package name (from `app.json`) and the SHA-1 of your build's signing key (`npx eas-cli@latest credentials` → Android → development).
3. Create a **Web application** OAuth client. Its client ID is used by both the app and the API.

### 2. API

Create a MongoDB Atlas database user, allow your development machine's IP in Network Access, and copy the cluster connection string. Replace the placeholders below; URL-encode any special characters in the password.

```bash
cd api
npm install
```

Create `api/.env` (or copy `api/.env.example`):

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cdc
PORT=3000
GOOGLE_CLIENT_IDS=<web-client-id>.apps.googleusercontent.com
JWT_SECRET=<random secret>
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=<cloud name>
CLOUDINARY_API_KEY=<api key>
CLOUDINARY_API_SECRET=<api secret>
```

`GOOGLE_CLIENT_IDS` is a comma-separated list of OAuth client IDs whose ID tokens the API accepts. Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Get the Cloudinary cloud name, API key, and API secret from the Cloudinary Console. Keep the API secret in `api/.env`; never put it in the mobile app.

```bash
npm run dev
```

Check that it's running: `http://localhost:3000/health`

### 3. App

From the repo root:

```bash
npm install
```

Create `.env` at the repo root (or copy `.env.example`). Use your computer's LAN IP, not `localhost`; on the phone, `localhost` refers to the phone itself.

```
EXPO_PUBLIC_API_URL=http://<your-lan-ip>:3000
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<web-client-id>.apps.googleusercontent.com
```

Build and install the development build (needed once, and again whenever native dependencies change):

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

Open the build link on your phone and install the APK. Then start the dev server:

```bash
npx expo start
```

Open the Cute Dog Counter development build on your phone and connect to the dev server. Your phone and computer need to be on the same Wi-Fi network.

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

The API test suite covers every route's success path plus its 400 and 404 cases, authentication (401s for missing, forged, and expired tokens), and per-user data isolation. CI runs typecheck, lint, tests, and build on every pull request.

## Roadmap

- [x] User accounts and authentication (Google Sign-In)
- [x] Community feed with a per-dog "Share publicly" toggle
- [ ] Deploy the API so the app works without a local server
- [x] API support for dog photos with Cloudinary signed uploads
- [x] App photo picker, upload flow, and photo display

## License

MIT. See [LICENSE](LICENSE).