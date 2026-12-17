# Product Hunt draft

Nothing here has been submitted. Product Hunt changes its form and its rules from time to time, so check the fields and limits on the submission page against this draft before you schedule anything. In particular, confirm how it wants video supplied (a link to a hosted video, or an upload) and the gallery image size.

**Schedule for:** a Tuesday, Wednesday or Thursday. A Product Hunt day starts at 00:01 Pacific time, which is 13:31 IST (in winter, when Pacific time is UTC−8). Schedule it for that minute so you get the whole day. Be online from 13:30 IST and answer comments until about 23:30 IST, which covers the US morning (up to 10:00 Pacific).

**Rules to keep to:** do not ask for upvotes, in public or in private. You can tell people the page exists and ask them to look at it and say what they think. Reply to every comment.

---

## Name

```
Quanta
```

## Tagline (60 characters at most)

```
A universe that rewrites its own physics
```

Counted: 40 characters (limit 60).

## Description (260 characters at most)

```
A living quantum-inspired field in your browser. Neural creatures evolve inside it, its laws of physics mutate every epoch, and it all becomes generative music. Free and open source, no sign-up, works offline and on phones.
```

Counted: 223 characters (limit 260).

## Links

- Website: https://quanta-universe.vercel.app/play/ (opens straight into the app. If the form wants a home page, use https://quanta-universe.vercel.app/)
- Source code: https://github.com/MadaraUchiha-tech/quanta

## Pricing

Free. Open source (MIT).

## Topics

Choose from what Product Hunt offers when you submit. Good fits, in order of preference: Open Source, Art, Music, Web App, Science, Games. Three is enough. Do not choose a topic that does not describe it.

## Maker's first comment

Post it the moment the page goes live.

```
Hi Product Hunt, I'm the maker of Quanta. Built with heavy help from Claude Code, an AI coding assistant, and I'm happy to talk about how that went.

The idea: a simulated universe that judges its own laws of physics and keeps changing them. Every point on screen holds a complex number (brightness is its size, colour is its phase). Neural creatures live in the field, eating, hunting and breeding with mutated brains. Every epoch, about 20 seconds, the universe scores its own laws and mutates the next set from the best it has found. Everything it does is turned into music as it goes.

You are not a spectator. Drag to paint vortices, drop a new species, entangle two regions so one mirrors the other, collapse a region by measuring it, or take over the thirteen dials of the physics yourself. Every universe has a name and a share link, and the Record button saves a 20-second clip with the soundtrack.

A few honest notes:
- It is quantum-inspired, not a quantum simulation. It is a cellular automaton built from quantum-flavoured ingredients and tuned to look alive.
- There is no server, no account, no analytics. It works offline after the first visit and on phones. It needs WebGL2, which recent Chrome, Edge, Firefox and Safari (iOS 15+) have.
- It is free and MIT licensed. The source is on GitHub: https://github.com/MadaraUchiha-tech/quanta

Try "Enter with sound" and headphones, then open Laws and push α and β to opposite signs. I would love to hear what universes you find, and which device you ran it on.
```

## Gallery order

Use real files from `site/assets/`. Product Hunt's recommended gallery size is around 1270 × 760 (check on the form); the figures are 1200 × 750 and will fit with little or no cropping.

| # | File | Size | What it shows | Caption |
|---|------|------|---------------|---------|
| Thumbnail | `icon-512.png` | 512 × 512 | The Quanta icon | (none) |
| 1 | `quanta-film.mp4` (or a hosted link to it) | 1280 × 720, 40 s | The film | The 40-second film, with the soundtrack the engine composed |
| 1 fallback | `film-poster.jpg` | 1280 × 720 | Poster frame, if video must be a link | Watch the film on the site |
| 2 | `fig-field.jpg` | 1200 × 750 | Phase field with vortices | Brightness is size, colour is phase |
| 3 | `fig-life.jpg` | 1200 × 750 | Creatures of several species | Neural creatures eat, hunt and breed |
| 4 | `fig-laws.jpg` | 1200 × 750 | Laws panel with the typeset equation | Thirteen constants, all yours to turn |
| 5 | `fig-sound.jpg` | 1200 × 750 | Fringes view with key and chord | The laws pick the key, the phases pick the chord |
| 6 | `quanta.gif` | 480 × 270, 4 s, 4.2 MB | Short loop | A few seconds of one universe |

If the thumbnail field accepts a GIF and you prefer motion, `quanta.gif` is the only animated asset and is 16:9, so it would need cropping to a square first. The icon is the safe choice.

## Short FAQ (paste into replies as needed)

**Is it really quantum?**
No. It is quantum-inspired. The field uses complex amplitudes and interference, and the effects (decoherence, tunnelling, entanglement, observation) borrow quantum ideas, but it is a cellular automaton, not a simulation of quantum mechanics.

**Do I need to sign up or install anything?**
No. Open the link. If you like it you can install it as an app from your browser, and it keeps working offline after the first visit.

**Does it work on my phone?**
Yes. It is tested on a real iPhone, and in Chrome, Firefox and Safari on a Mac. Android has been tested in emulation; if anything misbehaves on your Android phone, tell me the model and I will look. It needs WebGL2, which recent Chrome, Edge, Firefox and Safari (iOS 15 and later) have.

**Why is there no sound?**
Browsers do not allow audio until you tap. Choose "Enter with sound" on the first screen, or press S to toggle it.

**Does it collect any data?**
No. There is no server, no account, no analytics and no cookies.

**Can I share what I find?**
Yes. Share copies a link that recreates your universe (the laws plus the Big Bang seed). Record saves a 20-second clip with the sound. Save image saves a PNG.

**Is it open source?**
Yes, MIT licence: https://github.com/MadaraUchiha-tech/quanta

**What will you add next?**
This is the plan, in rough order. These are plans, not dated promises, and I will change course based on what people actually do with it.

1. **Mobile apps.** Quanta already installs from the browser as an app and works offline. Next is an App Store and Play Store version built from the same code, so it is easier to find and can use things like haptics when you touch the field.
2. **More laws of physics.** New kinds of field to choose from alongside the current one: a Schrödinger-style mode, reaction–diffusion chemistry, two fields that interact, and wider neighbourhoods. The universe would be able to evolve between them, not only within one.
3. **Community universe sharing.** An optional gallery where people publish a universe they found (its link and a short clip), browse other people's, and remix them. The app itself stays free of accounts and tracking; the gallery would be opt-in.

Two smaller additions may land first because they are quick: longer recordings, and MIDI output so musicians can play the universe through their own instruments.
