# Show HN draft

Nothing here has been posted. Read Hacker News's current Show HN rules (linked from its Guidelines page) before posting, because they change.

**Post at:** Tuesday, Wednesday or Thursday, 19:00 to 20:00 IST. That is 08:30 to 09:30 US Eastern in winter, when the US East Coast starts work and Europe is still reading. Be at the keyboard for the first four hours after posting, which is 19:00 to 23:00 IST.

**URL field:** https://quanta-universe.vercel.app/play/ (straight into the app; the landing page is the fallback if you would rather lead with the film). HN readers prefer something they can try at once. A "Show HN" must be something people can run, and this is.

**Read this first.** HN's Show HN guidelines (checked 16 Dec 2026) now say the project must be something you have "worked on personally and which you're around to discuss", and warn against "quickly-generated one-offs; anybody can do that now". Quanta was built quickly with an AI assistant, so: say so up front (the first comment does), know the code and the physics well enough to answer hard questions yourself, and consider posting only after you have spent real time with it and made changes of your own. A Show HN that looks like an undisclosed AI one-off tends to be flagged.

**Rules to keep to:** do not ask anyone for upvotes, in public or in private. Do not share the HN link with friends and ask them to vote; tell them it exists if they are curious and leave it there. Reply to comments yourself, in your own words.

---

## Title (80 characters at most)

Primary:

```
Show HN: Quanta – a browser universe that rewrites its own physics
```

Alternates:

```
Show HN: Quanta – GPU complex Ginzburg–Landau field with evolving creatures
```

```
Show HN: Quanta – a self-evolving cellular automaton with neural creatures
```

Pick the first for a general audience. Pick the second if you want to attract people who already know the equation. The third is the most literal.

Counted: primary = 66 characters, second alternate = 75, third alternate = 74 (limit 80).

---

## First comment (post it as soon as the submission is live)

```
Hi HN, I made this. Quanta is a living field of complex numbers that runs on your GPU in the browser, with creatures and a synth on top. https://quanta-universe.vercel.app/play/ (source: https://github.com/MadaraUchiha-tech/quanta, MIT).

How it was made: Built with heavy help from Claude Code, an AI coding assistant. I'm here to answer questions about the physics, the code and how working that way went.

Tested in Chrome, Firefox and Safari on macOS and on a real iPhone; Android so far only in emulation, so reports from Android phones are welcome.

What it is: each cell holds a complex number ψ, drawn as brightness = |ψ| and colour = phase. The dynamics are a discrete complex Ginzburg–Landau equation with a "chiral twist" on the neighbour coupling, plus a Lenia-style growth term driven by neighbour interference. A fragment shader does the update. The grid is small, at most 560 × 360 cells on desktop and smaller on phones, and is scaled up to the screen.

Not real quantum mechanics. I borrowed the vocabulary (decoherence as Born-rule collapse with probability |ψ|², tunnelling, entanglement as two regions locked as mirror image plus complex conjugate, global observation) because they make good, legible mechanics. It is a cellular automaton tuned to look alive, and the page says so.

Things I think are interesting:

- The laws evolve themselves. Thirteen constants define the physics. Every epoch (about 20 s) the universe scores how it behaved (structure × activity × density) and mutates the next set of laws from the best found so far. Heat death, saturation or a frozen field ends the epoch early and triggers a new Big Bang. It is a simple elitist search, not open-ended evolution, and the score is my taste in disguise.
- The creatures are not on the GPU. Each has a 12→8→5 network. The GPU reduces the field to a small coarse grid (amplitude, phase as cos/sin, activity) and that is read back to the CPU regularly, so the CPU never touches the full field. Creatures eat brightness, emit waves back into the field, hunt other species and breed with mutated brains. Up to about 380 alive at once.
- Audio is generative Web Audio, not samples. The laws choose key and mode (seven modes, including hirajoshi and lydian), the phase spectrum chooses the chord, and the population sets tempo and arpeggio density. There is an offline audio check in the test suite that renders a run through an OfflineAudioContext, and the soundtrack of the 40-second film on the landing page was made that way.
- No framework and no build step. About 2,600 lines of plain JavaScript and WebGL2. App code plus fonts is about 250 KB. It works offline after the first visit and installs as a PWA. No server, no account, no analytics.
- Tests: 12 unit tests (the engine runs 12,000 steps), 7 end-to-end checks in headless Chrome, and the offline audio check. CI runs them on every push, and Vercel deploys the site.
- Share links encode the 13 laws and the Big Bang seed in a short code, so a link reproduces a universe's starting point.

What is honestly rough:

- It needs WebGL2 with float render targets. Most recent browsers have it, but some devices and some browsers with hardware acceleration off do not, and you get an explanation screen instead.
- I do not track anything, so I have no data on how it performs on devices I have not tried. If it is slow or hot on yours, please tell me the device and browser.
- The fitness function is hand-tuned. The universe's idea of "interesting" is whatever I liked looking at.
- The creatures' brains evolve only by mutation and selection. There is no learning within a lifetime.
- There is also a terminal edition (terminal/quanta.py, standard library only, curses) with its own synth. It is the older and simpler sibling.

I would like to hear which constants or presets give you the best universes, and what you would change about the fitness score.
```

---

## Six likely questions, with candid answers

Use these as raw material. Rewrite them in your own words when you answer; do not paste.

**1. Is this actually quantum mechanics?**
No. The field is a classical complex-valued cellular automaton. "Quantum-inspired" means it uses complex amplitudes, interference, and effects that borrow the names and shapes of quantum ideas (Born-rule collapse, tunnelling, entanglement as a mirror constraint). There is no Hilbert space, no unitary evolution, no Schrödinger equation. Ginzburg–Landau is a classical model used for superconductors, lasers and chemical waves. The project page says "None of this is a faithful simulation of quantum mechanics" and I would rather people read that than discover it.

**2. How does it decide what is "interesting"?**
It averages three things over an epoch: how much structure there is (an entropy measure of the field), whether the density of bright cells sits in a middle band, and whether activity is in a middle band on a log scale, with a small bonus for sharp edges. Multiply them, get a score. If the universe dies or saturates the score is zero. The best laws so far are kept as a champion, whose record fades slowly so the search keeps moving, and the next epoch's laws are a mutation of it. It is a crude optimiser with my taste baked in. I would be happy to see better scores.

**3. Why WebGL2 and not WebGPU or WASM?**
Reach. WebGL2 with float render targets runs on current Chrome, Edge, Firefox and Safari including iOS 15 and later, and I wanted it to work on a phone with one tap. The field update is a fragment shader, so WebGPU compute would be nicer to write, but I have not ported it. WASM would not help much here, since the heavy part is on the GPU and the CPU part (creatures) is small.

**4. Do the creatures actually learn?**
Not within a lifetime. Each one has a fixed 12→8→5 network that reads the field around it and decides how to move, eat and emit. Offspring inherit a mutated copy, and now and then a mutation founds a new species. Selection comes from who eats enough to breed. So it is neuroevolution at toy scale, not reinforcement learning. I have not run controlled experiments on whether the creatures get "smarter" over time, so I will not claim they do.

**5. How is the music made? Is it samples or an ML model?**
Neither. It is a small synth built from Web Audio nodes (oscillators, filters, FM bells, delay and a convolution reverb), and a score generator that reads the simulation. The laws pick the key and mode, the phase spectrum picks the chord, population sets tempo and arpeggio density, and events trigger plucks, bells and sweeps. Because the audio engine can run on an OfflineAudioContext, the same code rendered the soundtrack of the film.

**6. How is this different from Lenia, or from other complex Ginzburg–Landau demos?**
It borrows from both and does not claim to have invented either. Lenia (continuous cellular automata with a growth function) is the source of the growth term. Complex Ginzburg–Landau spirals and defect turbulence are textbook behaviour; many demos show them. What is different here is the combination: the chiral twist on the coupling, the interference-driven growth, the creatures that read the field and write back into it, the laws that score and mutate themselves, and the music, all running live in a browser tab with no install. If you know a closer prior project I would like to link to it.

---

## After posting

- Do not edit the title once it is live.
- If it does not take off in the first hour, leave it. Do not repost the same URL. HN allows a resubmission after a gap, but the better move is to wait and post again only when there is something new to show.
- If a moderator emails or comments about the title or URL, respond politely and do what they ask.
- If someone reports it broken on their device, ask for browser, OS and GPU, reply with thanks, and open a GitHub issue for it yourself.
