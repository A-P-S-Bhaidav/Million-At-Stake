# Million At Stake (MAS) — E-Cell IIT Kharagpur

Structural foundation and interactive animation architecture for **Million At Stake (MAS)**, Entrepreneurship Cell, IIT Kharagpur.

## Color System
- **Main (60%)**: Midnight Black (`#05060A`, `#0A0D14`)
- **Secondary (30%)**: Pure White (`#FFFFFF`) with touches of Sand Beige (`#E4D5B7`)
- **Accent (10%)**: Lime Green (`#9EFF1A`)
- **Home Page Executive Hint (~5%)**: Subtle Light Energy Gold (`#F0D48A`)

## Architecture Overview
1. **Multi-Stage Landing Experience (`src/components/MasDynamicScene.jsx`)**
   - Trimmed circular E-Cell logo (`public/ecell-logo-circle.png`) subtle slide-in.
   - Escalating 1.5s vibration & energy buildup before shattering under gravity into thousands of tiny circular E-Cell logos pouring into a shallow-water wave heightfield (`src/engine/waterAndLighting.js`).
   - Particle shark composed of E-Cell logos leaping out of the water and smoothly dispersing mid-jump to sequentially form **`M` → `A` → `S`** above the water surface, with interactive cursor/touch scatter & spring reassembly.
   - Center typewriter reveal for **`"Million At Stake"`**, followed by stabilized alternating sharks leaping over `MAS` every 2 seconds.
2. **Glass Shatter Transition (`src/components/GlassShatterTransition.jsx`)**
   - Once stabilized, clicking/tapping fractures the live landing screen into a radial spiderweb glass shard mesh that tumbles downward under gravity to reveal the Home Page underneath.
3. **Home Page & 3D Page Road with Genie Scroll (`src/components/PageRoadHomePage.jsx` & `src/components/HomeSections.jsx`)**
   - Navigating forward or backward across any section drop-tilts the page flat into a 3D highway with a Genie pinch transition, gliding across intermediate sections (`1st → 3rd`, `5th → 3rd`, wheel, touch swipe, or keyboard) before rising upright.
   - Device-tailored layouts for **Desktop**, **Tablet**, and **Mobile** across all 7 sections (`Hero`, `What is MAS`, `MAS Timeline`, `Register`, `Previous investors and startups`, `Notable past funds`, `Contact info`).

## Development
```bash
npm install
npm run dev
```
