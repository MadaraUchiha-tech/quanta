# Press kit (draft)

This is the text for the press page at https://madarauchiha-tech.github.io/quanta/press/ and for anyone who asks for a description. Everything here is a plain statement of what Quanta is and does. There are no quotes, no review excerpts and no usage numbers, because there are none to cite.

## One-line description

```
Quanta is a free, open-source browser app where neural creatures evolve in a quantum-inspired field whose laws of physics rewrite themselves, and everything becomes music.
```

## 50-word description

```
Quanta is a living quantum-inspired field that runs entirely in your browser. Neural creatures evolve inside it, its thirteen laws of physics mutate every epoch, and everything you see becomes generative music. It is free, open source and private: no sign-up, no tracking, and it works offline and on phones.
```

## 150-word description

```
Quanta is a universe that rewrites its own physics. Every point on screen holds a complex number: brightness is its size and colour is its phase. A GPU simulation of a complex Ginzburg–Landau equation, with a chiral twist and a Lenia-style growth term, produces spirals, vortices and turbulence on its own.

Creatures with small neural networks live in the field. They eat brightness, emit waves, hunt other species and breed with mutated brains, and new species branch off. Every epoch, about twenty seconds, the universe scores its own laws and mutates the next set from the best it has found. A generative synth turns it all into music.

You can paint vortices, entangle or measure regions, turn the thirteen dials of the physics, and share a link or a clip of any universe. Quanta is quantum-inspired, not a quantum simulation. It is free, MIT licensed, collects nothing, and works offline.
```

Counted: One-line: 25 words, 171 characters; 50-word: 50 words, 308 characters; 150-word: 150 words, 894 characters.

## Fact sheet

| | |
|---|---|
| Name | Quanta |
| Tagline | A universe that rewrites its own physics. |
| What it is | A browser app: a quantum-inspired cellular automaton with evolving neural creatures and a generative synth |
| Live site | https://madarauchiha-tech.github.io/quanta/ |
| The app | https://madarauchiha-tech.github.io/quanta/play/ |
| Press kit | https://madarauchiha-tech.github.io/quanta/press/ |
| Source code | https://github.com/MadaraUchiha-tech/quanta |
| Licence | MIT for the code, images and film; fonts under the SIL Open Font License |
| Price | Free |
| Maker | MadaraUchiha-tech (an individual maker; handle only) |
| Platform | Any browser with WebGL2 and float render targets: recent Chrome, Edge, Firefox and Safari, including iOS 15 and later. Works on phones. Installable as a PWA. |
| Technology | Plain JavaScript and WebGL2, Web Audio. No framework, no build step. About 2,600 lines of JavaScript. App code plus fonts about 250 KB. |
| Privacy | No server, no account, no analytics, no cookies. Works offline after the first visit. |
| Field | A complex number per cell. Discrete complex Ginzburg–Landau equation with a chiral twist on the neighbour coupling, plus a Lenia-style growth term. |
| Quantum-inspired effects | Decoherence (Born-rule collapse with probability |ψ|²), tunnelling, entanglement (two regions locked as mirror image and complex conjugate), global observation |
| Creatures | Each has a 12→8→5 neural network. Up to about 380 alive at once; 8 colours × 6 shapes. |
| Laws | 13 constants (r, λ, μ, σ, Δt, D, α, β, τ, ω, κ, γ, η). Scored and mutated every epoch (about 20 s). Heat death or saturation triggers a new Big Bang. |
| Music | Generative Web Audio synth. The laws choose key and mode (7 modes), the phase spectrum chooses the chord, population sets tempo and arpeggio density. |
| Interaction | 5 tools (Vortex, Life, Measure, Vacuum, Entangle), 3 views (Phase, Fringes, Probability), 5 presets, live dials, keyboard shortcuts |
| Sharing | A named universe (like Ψ-7F3A) with a link that encodes the laws and the Big Bang seed. Record: a 20-second clip with soundtrack and small watermark. Save image: PNG. |
| Tests | 12 unit tests, 7 end-to-end checks in headless Chrome, an offline audio check. CI deploys to GitHub Pages. |
| Also | A terminal edition in pure Python (`terminal/quanta.py`, standard library only) |

An accurate way to describe it: "quantum-inspired". It is not a faithful quantum simulation, and the project says so.

## How it works, in four points

- **The field.** Every cell holds a complex number ψ. Brightness shows its size and colour shows its phase. A shader on the GPU updates it with a discrete complex Ginzburg–Landau equation (with a chiral twist and a Lenia-style growth term), so spiral waves, vortices and turbulence appear on their own.
- **The creatures.** Each has a 12→8→5 neural network that reads the field. They eat brightness, emit waves, hunt other species and breed with mutated brains. New species branch off.
- **The laws.** Thirteen constants define the physics. Every epoch the universe scores them (structure × activity × density) and mutates the next set from the best found so far. An autonomous director adds events such as fluctuations, entanglements, measurements, false-vacuum bubbles, panspermia and drifting constants.
- **The music.** A Web Audio synth takes its key and mode from the laws, its chord from the phase spectrum and its tempo from the population. Births, extinctions and cosmic events ring as plucks, bells and sweeps.

## Assets

All files are in the repository under `site/assets/` and are served from https://madarauchiha-tech.github.io/quanta/assets/. The press page at https://madarauchiha-tech.github.io/quanta/press/ should link the same files.

| File | Path | Size | Notes |
|------|------|------|-------|
| Film | `site/assets/quanta-film.mp4` | 1280 × 720, 40 s, 16.3 MB | With soundtrack |
| Film poster | `site/assets/film-poster.jpg` | 1280 × 720 | Poster frame for the film |
| Loop | `site/assets/quanta.gif` | 480 × 270, 4 s, 4.2 MB | Silent |
| Social card | `site/assets/og.jpg` | 1200 × 630 | Link preview image |
| Figure: field | `site/assets/fig-field.jpg` | 1200 × 750 | Phase field with vortex cores |
| Figure: life | `site/assets/fig-life.jpg` | 1200 × 750 | Creatures of several species |
| Figure: laws | `site/assets/fig-laws.jpg` | 1200 × 750 | Laws panel and equation |
| Figure: sound | `site/assets/fig-sound.jpg` | 1200 × 750 | Fringes view, key and chord |
| Closing image | `site/assets/closing.jpg` | 1600 × 900 | Used on the landing page |
| Icon, large | `site/assets/icon-512.png` | 512 × 512 | PNG |
| Icon, vector | `site/assets/icon.svg` | Scalable | SVG |

Other files in the same folder: `icon-180.png`, `icon-192.png`, `icon-maskable-512.png`, `favicon-32.png`.

Usage: the images and the film are released under the MIT licence, like the code (see the repository's `LICENSE` and the press page). Anyone may use them, in coverage or elsewhere. A link to the live site is appreciated but not required.

## Credits

- Made by MadaraUchiha-tech.
- Typefaces: STIX Two (title and body text, equations) and Hanken Grotesk (interface), both under the SIL Open Font License.
- Ideas borrowed, with thanks: the Ginzburg–Landau equation (a classic model of spiral waves and vortices in superconductors, lasers and chemical systems), and Lenia (continuous cellular automata with a growth function) for the growth term.
- Source code, images and film: MIT licence.

## Contact

Open an issue on GitHub: https://github.com/MadaraUchiha-tech/quanta

There is no email address for the project.
