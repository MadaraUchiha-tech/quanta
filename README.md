# Quanta

**A universe that rewrites its own physics.**

Quanta is a living, quantum-inspired field that runs on your graphics card, in your browser. Neural creatures evolve inside it, its laws of physics mutate every epoch, and everything you see becomes music.

**[Open the universe](https://quanta-universe.vercel.app/play/)** · [Website](https://quanta-universe.vercel.app/) · [Watch the 40-second film](https://quanta-universe.vercel.app/#film) · [Press kit](https://quanta-universe.vercel.app/press/)

![Quanta: spiral waves of phase with glowing creatures](site/assets/quanta.gif)

[![CI](https://github.com/MadaraUchiha-tech/quanta/actions/workflows/ci.yml/badge.svg)](https://github.com/MadaraUchiha-tech/quanta/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-7c5cff)
![No build step](https://img.shields.io/badge/build%20step-none-19a5a8)
![No tracking](https://img.shields.io/badge/tracking-none-f5d680)

## What you are looking at

Every point on the screen holds a complex number ψ. Its size is drawn as brightness and its angle as colour (domain colouring). Four systems run at once:

| | |
|---|---|
| **The field** | A twisted complex Ginzburg–Landau equation, the physics of superconductors and lasers, runs in a fragment shader. Spiral waves, vortices and defect turbulence appear on their own. |
| **The creatures** | Each carries a 12 → 8 → 5 neural network that reads the field around it. They eat brightness, emit coherent waves, hunt other species and breed. Brains mutate, and new species branch off. |
| **The laws** | Thirteen constants define the physics. Every epoch the universe scores its own laws and mutates the next ones from the best it has found. Heat death or saturation triggers a new Big Bang. |
| **The music** | The laws pick a key and mode, the phase spectrum picks the chord, the population sets the tempo, and births, extinctions and cosmic events ring as plucks, bells and sweeps. |

## Things to try

- Drag across the field with the **Vortex** tool to paint spinning phase.
- Open **Laws**, turn evolution off, and push α and β to opposite signs. Calm spirals break into turbulence (the Benjamin–Feir instability).
- **Entangle** a region and watch its mirror image on the far side copy every move.
- Drop a new species with **Life** next to an old one and see who survives.
- **Record** twenty seconds with sound. **Share** a link: it carries the laws and the Big Bang seed.

Keys: `1`–`5` tools · `Space` pause · `+`/`−` speed · `V` view · `S` sound · `L` laws · `M` mutate · `O` observe all · `N` Big Bang · `R` record · `C` copy link · `H` help.

## The physics

Each step, for every cell:

```
s     = Σₖ e^{iτk/8} ψₖ                 twisted neighbour sum, k = compass index 0…7 of the 8 neighbours
p     = Σₙ |ψₙ|                          neighbour amplitude
p_eff = (1−κ)·p + κ·|s|                  interference decides how much neighbours count
G     = 2·exp(−(p_eff−μ)² / 2σ²) − 1     Lenia-style growth window
ψ'    = ψ·(1 + Δt(r − D) + Δt·λ·G − Δt(1+iβ)|ψ|²) + Δt·D(1+iα)·s/8
ψ     ← ψ'·e^{iω}
```

which is an explicit Euler step of

> ∂ₜψ = rψ + D(1 + iα)∇²_τ ψ − (1 + iβ)|ψ|²ψ + λG(ψ)

with ∇²_τ a Laplacian whose neighbour weights are rotated by the chiral twist τ. D is capped at 1.2 / (1.5·Δt·(1 + α²)) so the explicit scheme stays stable for every gene combination.

On top of that sit four quantum-inspired effects:

- **Decoherence**: with probability γ per step, a cell is measured and collapses to |ψ| = 1 with Born-rule probability |ψ|², otherwise to 0.
- **Tunnelling**: with probability η, a cell takes the amplitude of a random distant cell.
- **Entanglement**: region B is forced to be the mirror image and complex conjugate of region A.
- **Observation**: collapses every cell at once.

This is not a faithful simulation of quantum mechanics. It is a cellular automaton built from those ingredients, tuned to be beautiful and alive.

### How the universe judges itself

Each epoch (2,400 steps) the universe averages statistics read back from the GPU and scores its laws:

```
fitness = H · exp(−((ρ − 0.45)/0.3)²) · exp(−((ln a − ln 0.12)/1.5)²) · (0.5 + min(1, 3e))
```

where *H* mixes the entropy of the amplitude distribution and of the amplitude-weighted phase distribution, ρ is mean |ψ|, *a* is mean |Δψ| per step and *e* is the edge density. The champion's score decays by 3% per epoch, so the search never freezes. The next laws are a Gaussian mutation of the champion.

### Creatures

Every 3 steps each creature reads 12 inputs: amplitude in four directions and at its own position, Re ψ and Im ψ, its energy, the direction of the nearest foreign creature, an internal oscillator and a bias. They pass through a tanh network to 5 outputs: velocity x/y, eat, emit and reproduce. Eating gains 0.32·|ψ|² and drains the field through an effects texture. Emitting injects a coherent wave of the creature's own phase. Offspring inherit mutated weights, and 3.5% of births found a new species. The field is read back as a small RGBA8 summary each frame, so creatures, evolution and music all run on the CPU from one 20 KB transfer.

## Architecture

```
site/                       deployed as-is to Vercel (no build step)
  index.html                landing page with a live hero universe
  play/index.html           the app
  press/index.html          press kit
  js/gl/sim.js              WebGL2 field: step, stats readback, display and creature shaders
  js/engine/rule.js         13-gene genome, presets, seeded RNG, share codes
  js/engine/life.js         neural creatures and species
  js/engine/evolver.js      fitness and epochs
  js/engine/world.js        orchestration and the autonomous director
  js/engine/music.js        state → musical score
  js/audio.js               Web Audio synth with a lookahead scheduler
  js/runtime.js             frame loop, resize, capture
  js/app.js                 UI controller
  sw.js                     offline cache
tests/                      unit tests (node:test), end-to-end and audio checks (headless Chrome)
tools/capture.mjs           regenerates every screenshot, the OG card, the film and the GIF
terminal/quanta.py          the original terminal edition (pure Python standard library)
```

Engine modules have no DOM or WebGL dependency, so they run and are tested in Node.

## Run it locally

```sh
git clone https://github.com/MadaraUchiha-tech/quanta && cd quanta
npm run serve            # http://localhost:8080
npm test                 # unit tests
npm run test:e2e         # 7 end-to-end checks in headless Chrome
npm run test:audio       # renders 20 s of the synth offline and checks it for clipping and clicks
npm run test:safari      # the live site in real Safari (one-time: sudo safaridriver --enable, then Safari → Settings → Developer → Allow remote automation)
npm run test:browsers    # live site in WebKit (Safari engine) and Chrome, desktop and phone (needs: npm i --no-save playwright && npx playwright install webkit)
node tools/capture.mjs   # rebuild screenshots, OG card, film and GIF (needs ffmpeg)
```

Requirements: a browser with WebGL2 and floating-point render targets (recent Chrome, Edge, Firefox, and Safari on macOS or iOS 15+). The tests need Node 20+ and Chrome; set `CHROME_PATH` if it isn't found automatically.

### Terminal edition

```sh
python3 terminal/quanta.py            # needs a 256-colour terminal; sound via ffplay or afplay
python3 terminal/quanta.py --headless 400 --size 100x30
```

## Privacy

There is no server, no account, no analytics and no cookies. The simulation and the music run on your device. After the first visit the app works offline and can be installed.

## License

[MIT](LICENSE), for the code and for every image and video in `site/assets` (including the film), so they can be reused freely. Fonts: STIX Two and Hanken Grotesk, both under the SIL Open Font License (texts in `site/fonts`).
