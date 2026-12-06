# Kapagi — Next.js UI only

Kapagi is a geography quiz game with three stages: Flag Match, Map Shapes
(real country shapes), and Famous Places (one verified photo per country).
197 countries, 25 sub-region chapters, a 3D globe, an AI voice host that
speaks fun facts and roasts with the device voice, a synthesized sound
picker, and a mocked multiplayer room and leaderboard.

This project is the **UI only**. There is no server code, no API routes, no
server actions, no database, and no backend of any kind.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## What was stripped out (from the Bun space version)

- `server/src/actions.ts`, `server/src/schema.ts`, Drizzle migrations, `app.db`
- `client/src/api.ts` — the typed RPC client (nothing in the game imported it)
- `@hatch/space-sdk` — the space runtime, its `spaceQueryClient`, and the
  `hatch-space-root` wrapper in `main.tsx`
- `@tanstack/react-query`, `recharts`, `zod`, `drizzle-orm` — unused by the UI

## What is mocked (same as the space version)

- **Multiplayer room** — Maya, Jordan, Noor, Sam, Priya and Nova the AI host
  are template players; the lobby fills in on timers and rival scores are
  simulated live during a run.
- **Global scoreboard** — template players plus your own best full run from
  localStorage.
- **Profile and personal bests** — stored in localStorage on the device only.
  Joining with country + username + email does not create an account yet.

## What changed in the port

- The game mounts client-side only (`ssr: false` in `app/page.tsx`): it
  reads localStorage, uses WebAudio, speech synthesis, and a WebGL globe,
  so server rendering would only cause hydration mismatches.
- Images moved from bundler imports to `public/assets/` and plain URL
  strings (`/assets/flags/lr.png`, `/assets/places/kpatawee-falls.jpg`, …).
  No asset was downloaded or re-hosted: the files are the same ones from
  the space version. Flag images are local PNGs; place photos are local
  files from Wikimedia Commons and public photo libraries.
- Styling is the same `theme.css` (Tailwind v4): burgundy/pink/purple/
  orange/blue/green palette, Unbounded display type, Outfit body,
  IBM Plex Mono numbers, Aurora Meridian animated background.

## Still needs a real device test (known from the space version)

- The AI voice host (device speech synthesis) has never been heard in a
  test run.
- Full-screen map/globe behaviour (native Fullscreen API vs the overlay
  fallback) needs a device test.
