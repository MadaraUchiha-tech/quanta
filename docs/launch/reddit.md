# Reddit drafts

Nothing here has been posted. One tailored post per subreddit, in the order the launch plan uses them.

**Read this first**

- Subreddit rules change and differ in how they treat self-promotion. I have written these from general knowledge of each community and have not been able to check the live rules, so open each subreddit's sidebar and rules page the day before and adjust. If a rule contradicts something below, the rule wins.
- Reddit's general expectation (the "9:1" guideline) is that you take part in a community before you promote in it. Before your first post in a subreddit, spend a few days commenting usefully on other people's work there. If your account is new or has no history, expect removals.
- Post one subreddit per day at most, from a different angle each time. Never post the same title twice. Never cross-post a block of the same text to several subs on one day.
- Reply to every comment for the first few hours. Say it is yours in the post ("I made this") and put the link where the rules allow it.
- Do not ask for upvotes, and do not ask friends to upvote.
- **Best time:** Tuesday to Thursday, 18:30 to 20:30 IST (08:00 to 10:00 US Eastern in winter). Stay for at least two hours after posting.
- Video: for subs that want video uploaded natively, upload `site/assets/quanta-film.mp4` (40 s, 1280 × 720, 16.3 MB, with sound). Reddit tends to give uploaded video far more reach than a link. Put the site link in the first comment, or in the body if the sub allows it.

| Order | Subreddit | Format | Needs native video? |
|-------|-----------|--------|---------------------|
| 1 | r/InternetIsBeautiful | Link post, title only | No: it is a link sub |
| 2 | r/creativecoding | Video upload plus text | Yes, upload |
| 3 | r/generative | Video upload | Yes, upload |
| 4 | r/proceduralgeneration | Video upload plus technique text | Yes, upload |
| 5 | r/WebGL | Link or text post, technical | Not required; clip helps |
| 6 | r/cellular_automata | Video upload or link plus text | Preferred, upload |
| 7 | r/alife | Link or text post | Not required |
| 8 | r/Physics | Probably skip; modmail first | See notes |

---

## 1. r/InternetIsBeautiful

This sub is for websites and is, as I understand it, strict about posts being a direct link to the site, with no editorialising and with limits on promoting your own work. Check the rules for whether a creator can post their own site, and for the required title style. If it is allowed, post it plain.

Type: link post to https://quanta-universe.vercel.app/play/ (lands in the app; there is a one-tap entry gate that offers sound or silence). Do not upload a video here.

Title:

```
A living quantum-inspired field in your browser where creatures evolve and the physics rewrites itself
```

Body: none (link posts have no body). If the sub allows a creator comment, post this as the first comment:

```
I made this (built with heavy help from Claude Code, an AI coding assistant). Press "Enter with sound" and try the Vortex tool: drag across the field. Open Laws (L) to turn the physics dials yourself. No sign-up and nothing is tracked. Source: https://github.com/MadaraUchiha-tech/quanta
```

---

## 2. r/creativecoding

Creative coding showcase communities like to see the thing running and the technique explained in a couple of sentences. Upload the film, put links in the body.

Type: video upload (`quanta-film.mp4`) with body text.

Title:

```
Quanta: a GPU complex Ginzburg–Landau field where neural creatures evolve and the physics mutates itself (WebGL2, no build step)
```

Body:

```
I made a browser toy called Quanta (built with heavy help from Claude Code, an AI coding assistant). Every cell holds a complex number ψ (brightness = |ψ|, colour = phase). The update is a discrete complex Ginzburg–Landau equation with a chiral twist on the neighbour coupling, plus a Lenia-style growth term, in a fragment shader.

On top of that:
- creatures with 12→8→5 neural networks that read the field, eat brightness, emit waves, hunt and breed
- a 13-constant "genome" for the physics that the universe scores and mutates every ~20 seconds
- a generative Web Audio synth that takes its key, chord and tempo from the simulation

Plain JavaScript and WebGL2, about 2,600 lines, no framework and no build step. It is not a real quantum simulation; the quantum bits (decoherence, tunnelling, entanglement as a mirror constraint) are borrowed mechanics.

Try it: https://quanta-universe.vercel.app/play/
Source (MIT): https://github.com/MadaraUchiha-tech/quanta

The film above is rendered by the same engine, with the soundtrack it composed. Happy to answer questions about the shader or the audio.
```

---

## 3. r/generative

Mostly a visual-art space, so lead with the moving image and keep the text short. Many generative art subs want the process described in a comment rather than the post body, so put the technical note in a first comment.

Type: video upload (`quanta-film.mp4`).

Title:

```
Quanta: a universe that rewrites its own physics (brightness is amplitude, colour is phase)
```

Body: none, or one line: `Made with WebGL2. It runs live in your browser.`

First comment:

```
I made this (built with heavy help from Claude Code, an AI coding assistant). Each cell holds a complex number; brightness is its size and colour is its phase. The laws that drive it, thirteen constants, are scored and mutated by the universe itself about every 20 seconds, and the music is generated from the state of the field. Nothing is scripted in the app; the film uses a few scripted events. Run it yourself, no sign-up: https://quanta-universe.vercel.app/play/ . Source: https://github.com/MadaraUchiha-tech/quanta
```

---

## 4. r/proceduralgeneration

This community likes technique. Lead with what is procedural, and be specific about what generates what.

Type: video upload (`quanta-film.mp4`) with body.

Title:

```
Procedural physics: a browser universe that scores and mutates its own 13-constant laws, with neural creatures and generated music
```

Body:

```
Quanta generates three layers at once.

1. The field. A complex Ginzburg–Landau update on the GPU produces spiral waves, vortices and defect turbulence. Nothing is drawn by hand.
2. The laws. Thirteen constants define the physics. Every epoch (about 20 s) the universe scores the epoch (structure × activity × density), keeps the best laws found so far as a champion, and mutates the next set from it. Heat death, saturation or a frozen field forces a new Big Bang.
3. The life and the music. Creatures (12→8→5 networks) read a coarse readback of the field, eat, emit waves and breed with mutated brains. The synth takes its key and mode from the laws, its chord from the phase spectrum and its tempo from the population.

Every universe has a name and a share link that encodes the laws plus the Big Bang seed.

It is a cellular automaton, not a real quantum simulation. Play: https://quanta-universe.vercel.app/play/ . Source (MIT): https://github.com/MadaraUchiha-tech/quanta

Which part would you want to see made more procedural?
```

---

## 5. r/WebGL

Technical audience. Lead with the GL specifics, and be honest about the requirement.

Type: text post with links, or link post with a first comment. Add a clip if allowed.

Title:

```
Quanta: a WebGL2 complex Ginzburg–Landau field with float render targets, creatures and generative audio (no framework, no build)
```

Body:

```
I made Quanta (built with heavy help from Claude Code, an AI coding assistant), a browser app where the simulation state (a complex number per cell) lives in float textures and is advanced by a fragment shader, then drawn as domain colouring (brightness = |ψ|, colour = phase).

Some details that might interest this sub:
- It needs WebGL2 with float render targets. It shows an explanation screen when that is missing instead of failing quietly.
- The CPU only sees a coarse reduction of the field. A stats pass renders to a small RGBA8 target (|ψ|, cos φ, sin φ, activity) and that is read back with readPixels. Creatures, which have small neural networks, run on the CPU against that coarse grid and write waves back into the field.
- Views: phase, fringes (interference pattern), probability.
- About 2,600 lines of plain JavaScript, no framework, no build step; app code plus fonts are about 250 KB. It works offline and installs as a PWA.
- There is a headless-Chrome end-to-end suite (7 checks) plus unit tests (12) and an offline audio check.

Live: https://quanta-universe.vercel.app/play/
Source (MIT): https://github.com/MadaraUchiha-tech/quanta

If you run it on a device where it is slow, or where float render targets are missing, I would like to know the device and browser.
```

---

## 6. r/cellular_automata

A small, knowledgeable community. Be precise about what is and is not a CA.

Type: video upload or link, with body. Check the sub's rules.

Title:

```
A continuous-state, complex-valued CA whose update rule is scored and mutated by the universe itself (plus neural creatures)
```

Body:

```
Quanta is a cellular automaton where each cell holds a complex number. The local rule is a discrete complex Ginzburg–Landau update, with a chiral twist on the neighbour weights and a Lenia-style growth term driven by neighbour interference. The rule has 13 real parameters.

The rule evolves: every epoch (~20 s) the system scores itself (entropy-like structure × a mid-band activity term × a mid-band density term), keeps the best parameter set found as a champion, and mutates the next epoch's rule from it. It is a simple elitist search; the score is hand-made and the whole thing is closer to a toy than to a study of open-ended evolution.

On top: "quantum" effects implemented as local or paired rules (Born-rule collapse with probability |ψ|², random tunnelling, entanglement as two regions locked mirror-and-conjugate), and agents with small neural networks that read and write the field.

It runs in the browser on the GPU. Play: https://quanta-universe.vercel.app/play/ . Source (MIT): https://github.com/MadaraUchiha-tech/quanta

I would like pointers to prior work I should be citing, especially on rule spaces for continuous CAs.
```

---

## 7. r/alife

Careful with claims. This community will push back on "evolution" and "life" language, so use measured wording.

Type: text post with link, or link post. Check rules on self-promotion.

Title:

```
Quanta: toy neuroevolution plus evolving physical laws in a browser CA (not claiming open-endedness)
```

Body:

```
I built a browser toy (built with heavy help from Claude Code, an AI coding assistant) in which two things evolve at different timescales.

Fast: creatures with 12→8→5 networks that read a coarse view of a complex-valued field. They eat brightness, emit waves, hunt other species and breed. Offspring get mutated weights, and now and then a mutation founds a new species (up to about 380 alive, 8 colours × 6 shapes). There is no learning within a lifetime, only mutation and selection.

Slow: the 13 constants of the field's physics. Every epoch (~20 s) the universe scores itself and mutates the next laws from the best found so far. Heat death or saturation restarts it.

I am not claiming open-ended evolution. The fitness for the laws is hand-designed, and the creatures' ecology has not been studied systematically. I would like to know whether people here see anything worth measuring, and what you would instrument first.

Play: https://quanta-universe.vercel.app/play/
Source (MIT): https://github.com/MadaraUchiha-tech/quanta
```

---

## 8. r/Physics (probably skip)

r/Physics is, as I understand it, strict about self-promotion and has rules about what counts as physics content. A toy that borrows quantum words is exactly the kind of post that gets removed or draws sharp, fair criticism. My recommendation is to skip it, or to message the moderators first (draft below) and only post if they say yes. If you post, frame it as a toy, not as physics, and do not use "quantum" in the title as a claim.

Modmail draft:

```
Hello, I made a free, open-source browser toy (built with heavy help from Claude Code, an AI coding assistant) that animates a classical complex Ginzburg–Landau field with some quantum-flavoured rules (Born-rule-style collapse, tunnelling, a mirror "entanglement" constraint). It is explicitly not a simulation of quantum mechanics. Would a post about it be acceptable here, and if so under which flair or thread? If not, I will not post it. Thank you.
```

If approved, title:

```
A toy: animating a complex Ginzburg–Landau field in the browser (explicitly not a quantum simulation)
```

Body:

```
This is a free browser toy, not a physics result. The field is a classical complex-valued cellular automaton with a discrete complex Ginzburg–Landau update (the model behind spiral waves and defect turbulence in lasers and superconductors) and a chiral twist on the coupling. I added some effects named after quantum ideas (collapse with probability |ψ|², tunnelling, a mirror-and-conjugate "entanglement" constraint) because they make good mechanics. It has no Hilbert space and no unitary evolution, and I would not claim it simulates quantum mechanics.

Interactive: https://quanta-universe.vercel.app/play/
Source: https://github.com/MadaraUchiha-tech/quanta

I would welcome corrections on how I describe the Ginzburg–Landau part.
```

---

## Optional extras (not requested; check rules first)

- A weekly "show off" or "self-promotion" thread in a general web or JavaScript sub is usually a safer place to share than a standalone post. Look for a pinned thread.
