Code phase for: $ARGUMENTS

You are in the CODE phase. Implement the plan precisely.

Ground rules for this codebase:
- Follow the existing patterns: all Firestore `onSnapshot` listeners live in `App.tsx`, components read from Zustand store only
- New types go in `src/types.ts` before anything else
- New Zustand state fields go in `src/store.ts`
- Use `cn()` from `src/lib/utils.ts` for conditional class names
- Use existing CSS classes (`industrial-btn`, `industrial-card`, `industrial-input`, `industrial-grid`) before writing new styles
- Admin-only actions must check role from the Zustand store user object
- Firebase writes use the `db`/`storage`/`auth` exports from `src/firebase.ts`
- Use `motion` (not framer-motion) for any new animations

Implementation order (always follow this):
1. Types (`src/types.ts`)
2. Store (`src/store.ts`)
3. Firebase listeners in `App.tsx` if new real-time data is needed
4. Core logic / Firebase writes (inside the relevant view or component)
5. UI (view or component file)

After each file change, verify TypeScript compiles: `npm run lint`

Do not add features beyond what was planned. End with: "Code complete. Ready for /test."