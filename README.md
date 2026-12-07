# Million At Stake — The Shark Tank of Kharagpur

Official 3D WebGL interactive web platform for **Million At Stake (MAS)**, **Entrepreneurship Cell, IIT Kharagpur**.

## Tech Stack
- **TypeScript + React 19 + Vite 6**
- **Three.js (WebGL PBR & Custom GLSL Shaders)** — GPU `InstancedMesh` 3D E-Cell beveled medallions, anatomical 3D Great White Shark rig, 3D money bundles, and real-time 3D planar mirror glass-water reflections
- **Tailwind CSS v4** — Edge-to-edge minimal-padding responsive layout architecture
- **Framer Motion + GSAP** — Liquid Navbar indicator physics, 3D magnetic-tilt Gallery vaults, and zero-lag 120fps ref-driven Page Road Genie scrolling
- **Lucide React** — Crisp UI iconography

## Key Features
1. **3D WebGL Landing Choreography (`src/components/Mas3DScene.tsx`)**
   - Dual-edge 3D particle integration (half left edge, half right edge) into a 3D beveled circular E-Cell medallion.
   - Smooth Thanos-snap disintegration wave into an invisible obsidian-glass 3D water surface with real-time planar mirror reflections (`src/three/GlassWaterReflector.ts`).
   - Anatomical 3D Great White Shark (glowing eyes, articulated open mouth, sharp conical white teeth, side pectoral fins, dorsal & caudal fins) continuously disintegrating from start to end of its leap into a monumental 3D-extruded **`M A S`**.
   - Center showcase featuring the big **Million At Stake** logo (Landing only), `"Entrepreneurship Cell, IIT Kharagpur presents"`, `"Million At Stake"` with an animated SVG highlighter & pen flourish on `"Million"`, and `"The Shark Tank of Kharagpur"`.
   - Stabilized 3D sharks leaping over `MAS` while opposite-side thrown 3D logo-particle money bundles are intercepted and eaten at randomized mid-air positions.
2. **Radial Spiderweb Glass Shatter (`src/components/GlassShatterTransition.tsx`)**
   - Fractures the composite 3D WebGL + typography landing frame into tumbling 3D glass shards to reveal the Home Page.
3. **Home Page & Ambient Underwater Predator (`src/components/PageRoadHomePage.tsx`)**
   - **Navbar (`src/components/Navbar.tsx`)**: Features the MAS logo, liquid active pill, cursor spotlight, `Gallery` after `Register` (`Hero` & `Past Funds` removed), and a staggered frosted-glass mobile drawer.
   - **Predator Current Shark Timeline (`src/components/SharkTimelineSection.tsx`)**: Live swimming Great White Shark patrolling and darting between sonar milestone nodes.
   - **Static & Kinetic Gallery (`src/components/GallerySection.tsx`)**: 3D magnetic-tilt architectural vaults paired with counter-flowing 3D kinetic streams.
   - **Underwater Ambient 3D Shark (`src/components/UnderwaterAmbientShark.tsx`)**: Roams random curved spline paths from edge to edge behind the Home Page with underwater caustic blur.
   - **120fps Natural-Direction Page Road Genie Scroll**: Direct GPU compositor ref transforms with zero React re-render lag.

## Local Development
```bash
npm install
npm run dev
```
