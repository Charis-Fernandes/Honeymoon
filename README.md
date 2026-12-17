# Hanoi → Turkey | Interactive 3D Couple Journey

A mobile-first, zero-backend **3D interactive love letter & virtual trip** built with **Vite + React + TypeScript + Tailwind CSS + React Three Fiber**.

Walk together through five connected 3D scenes—from a boarding pass in Hanoi to a morning flight, an Istanbul Bosphorus café date, Isparta lavender & Konya tulip fields, and a sunrise hot air balloon ride over Cappadocia.

---

## Scenes & Features

1. **Boarding Gate (`intro`)** — Pastel storybook boarding pass (`HAN → IST / NAV`) with passenger name, seats, gate, and automatic soundtrack playback.
2. **Morning Flight (`plane`)** — Front-facing side-by-side window seats, drifting sunlit clouds, live `7,415 km` countdown, popup flight memories, and a **Look Out Window** camera toggle.
3. **Istanbul Café Date (`cafe`)** — Golden-afternoon Bosphorus terrace with tulip *çay* glasses, pistachio baklava, and **Sit for Date** opposite-chair seating with flippable date prompt cards.
4. **Turkish Flower Fields (`flowers`)** — `InstancedMesh` Isparta lavender bushes + **Swing Her** wooden swing interaction on the left, and sculpted cup-shaped Konya tulips on the right.
5. **Göreme, Cappadocia (`balloon` & `ending`)** — Walkable valley with fairy chimneys and striped glowing hot air balloons; **Hop In** the wicker basket for a smooth 60fps sunrise climb to `700 m` with 360° free-look orbit and a final letter with a prefilled **"Send a note back"** link.

### Couple Interactions & Controls
- **360° Free-Look Camera** — Drag anywhere on screen (touch or mouse) to look around freely in every scene; pinch/scroll to zoom.
- **Mobile Touch Joystick + Keyboard** — Floating thumb joystick on mobile and `WASD` / Arrow keys on desktop.
- **Carry Her & Hug** — Available anytime both characters are standing/walking (`Café`, `Flowers`, and `Cappadocia` ground).
- **Audio Player** — Auto-plays `public/music/theme.mp3` (with a gentle Web Audio chime fallback) and lets users upload any local MP3 persisted in browser **IndexedDB**.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **Tailwind CSS v4** + **Lucide Icons**
- **Zero backend / zero database** — all copy, photos, and audio live in the repo or browser IndexedDB.

---

## Getting Started

```bash
# Install dependencies
npm install

# Run locally (expose on local Wi-Fi to test on your phone)
npm run dev -- --host

# Type-check and build for production
npm run build
```

---

## Personalizing Your Trip

1. **Text, Names, Passcode & Links:** Edit [`src/config/tripData.ts`](src/config/tripData.ts):
   - Set `herName`, `yourName`, `flight` details, `planeMemories`, `cafePrompts`, `flowerMemories`, and `finalLetter`.
   - Set `passcode.enabled: true` and `passcode.code` if you want a lightweight passcode gate before the boarding pass.
   - Update `finalLetter.replyHref` to your `mailto:`, WhatsApp (`https://wa.me/...`), or Zalo link.
2. **Photos:** Drop compressed `.webp` photos (~100–250 KB) into `public/photos/` and reference them as `./photos/your-photo.webp` in `src/config/tripData.ts`.
3. **Soundtrack:** Place your compressed `.mp3` at `public/music/theme.mp3` so it plays automatically when the link is opened.

---

## Deploying

### GitHub Pages (Included)
This repo includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and `base: './'` in [`vite.config.ts`](vite.config.ts):
1. Push to a **Public** GitHub repository on the `main` branch.
2. Open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

### Vercel (Best for Private Repos)
If you want to keep your photos and letters in a **Private** repo:
- Push to a private GitHub repo and import it at [vercel.com/new](https://vercel.com/new), or run `npx vercel --prod` from the project root.

---

## Commercial / Paywall Notes

If you decide to turn this into a paid personalized gift service:
- Because all text, photos, and music are isolated in `src/config/tripData.ts`, `public/photos/`, and `public/music/`, you can generate custom builds per customer—or move `tripData` into a hosted JSON/Supabase record behind a Stripe checkout flow.
- Keep `All Rights Reserved` (or a custom commercial license) if you do not want others redistributing your customized assets or scenes.
