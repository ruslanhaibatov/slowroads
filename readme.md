# slowroads

a chill endless driving game with procedurally generated roads.

## stack

- **client** — react 18, typescript, three.js, zustand, vite
- **server** — node.js, express, better-sqlite3
- **shared** — typescript types

## quickstart (windows powershell)

```powershell
# step 1 — install client dependencies
cd client
npm install

# step 2 — run the game
npm run dev
```

then open [http://localhost:3000](http://localhost:3000)

```powershell
# optional — install and run server (leaderboard)
cd ..\server
npm install
npm run dev
```

## quickstart (mac / linux)

```bash
cd client && npm install && npm run dev
```

## controls

| key | action |
|-----|--------|
| `↑` / `W` | accelerate |
| `↓` / `S` | reverse |
| `←` / `A` | steer left |
| `→` / `D` | steer right |
| `Space` | brake |
| `C` | switch camera |
| `H` | toggle hud |
| `Esc` | pause |

## worlds

- 🌲 **forest** — dense woodland, winding roads, rich greens
- ⛰️ **mountains** — alpine switchbacks, pine trees, guardrails
- 🏜️ **desert** — long straights, cacti, sand dunes
- 🌆 **city** — night drives, buildings, streetlights

## vehicles

- 🚗 sedan — balanced
- 🚙 suv — high and comfortable
- 🏎️ sports — fast and low
- 🛻 pickup — big and powerful
- 🚐 van — rolling home vibes

## time of day

dawn · day · dusk · night

## weather

clear · cloudy · foggy · rain · snow

## project structure

```
slowroads/
├── readme.md
├── client/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── config/          # biome + car configs
│       ├── stores/          # zustand state
│       ├── utils/           # math, noise, catmull-rom
│       ├── styles/          # global css
│       ├── components/
│       │   ├── menu/        # menu + game screen
│       │   ├── hud/         # in-game overlay
│       │   └── ui/          # pause menu
│       └── game/
│           ├── engine/      # game loop, camera, input
│           ├── road/        # procedural road + mesh
│           ├── terrain/     # terrain system
│           ├── vehicle/     # physics + 3d models
│           ├── environment/ # trees, rocks, buildings
│           └── sky/         # sky, sun, clouds, weather
├── server/
│   └── src/
│       ├── index.js
│       ├── routes/
│       └── db/              # sqlite schema + queries
└── shared/
    └── types/               # typescript interfaces
```

## troubleshooting (windows)

**gyp ERR / node-gyp errors** — better-sqlite3 needs build tools.
run this once as administrator, then retry `npm install`:
```powershell
npm install --global windows-build-tools
```
or install only client (server is optional):
```powershell
cd client
npm install
npm run dev
```

**'reset' is not recognized** — that's a unix command, ignore it.
just run commands one at a time in powershell.

made with love by ruslan❤️

**cannot find path ...server\client** — make sure you `cd` into
the right folder before running commands. always check with `pwd`.
