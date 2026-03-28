# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server on port 3000 (0.0.0.0)
npm run build     # Production build to dist/
npm run preview   # Preview production build
npm run lint      # TypeScript type-check only (no emit)
npm run clean     # Remove dist/
```

There is no test runner configured.

## Architecture

**AlfajarWorkHub** is a single-package React 19 SPA (no monorepo) with Firebase as the sole backend. No traditional router — navigation is driven by `activeView` state in [src/App.tsx](src/App.tsx).

### State & Data Flow

- **Zustand** (`src/store.ts`) is the single global store. All Firestore data flows into it.
- **App.tsx** owns all `onSnapshot` Firestore listeners and writes into the Zustand store. Components read from the store — they do not subscribe to Firestore directly.
- Authentication is Google OAuth (`signInWithPopup`). Admin role is detected by email match (`feyroozecode@gmail.com`) or Firestore role field.

### Routing Pattern

No React Router. `App.tsx` renders one of five view components based on `activeView` string state:
- `dashboard`, `projects`, `my-tasks`, `settings`, `project-{projectId}`

The `Sidebar` component sets `activeView` via a prop callback.

### Firebase Collections

| Collection | Purpose |
|-----------|---------|
| `/users/{userId}` | Profiles, role (ADMIN/MEMBER), presence |
| `/projects/{projectId}` | Project metadata |
| `/projects/{projectId}/members/{memberId}` | Membership |
| `/tasks/{taskId}` | Tasks (status: TODO/IN_PROGRESS/REVIEW/DONE) |
| `/channels/{channelId}` | Chat rooms (PROJECT/GENERAL/DIRECT) |
| `/channels/{channelId}/messages/{messageId}` | Chat messages |
| `/files/{fileId}` | Cloud Storage file metadata |
| `/portals/{portalId}` | Client portal config |

Security rules are in `firestore.rules`.

### AI Integration

Gemini 3 Flash is called directly from the frontend via `@google/genai`. The `GEMINI_API_KEY` env var is injected by Google AI Studio at runtime. The `AISummary` component reads from the Zustand store to build the prompt.

### UI / Styling

Tailwind CSS v4 with a custom industrial design system defined in `src/index.css`. Key CSS component classes: `industrial-btn`, `industrial-input`, `industrial-card`, `industrial-grid`. Custom tokens: colors (`--color-accent: #2563EB`, `--color-danger`, etc.), fonts (Inter + JetBrains Mono). Animations use the `motion` package (Framer Motion fork).

### Environment

Copy `.env.example` to `.env.local`. Required: `GEMINI_API_KEY`. Firebase SDK config is read from `firebase-applet-config.json` (committed), not env vars. The `DISABLE_HMR` env flag disables Vite HMR (used in Cloud Run).

### Key Files

- `src/firebase.ts` — Firebase app init and exported `auth`, `db`, `storage`
- `src/types.ts` — All TypeScript interfaces and enums
- `src/store.ts` — Zustand store shape and setters
- `vite.config.ts` — Alias `@` → project root; exposes `GEMINI_API_KEY` to client
