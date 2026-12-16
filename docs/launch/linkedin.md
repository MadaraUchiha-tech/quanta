# LinkedIn post

Nothing here has been posted. Post it as yourself (first person), from your own profile, with the film uploaded natively. LinkedIn shows native video and documents to more people than links, and it hides posts that push readers off the platform, so keep the links in the first comment, not in the post body.

**Best time:** Tuesday to Thursday, 14:30 to 15:30 IST (09:00 to 10:00 in the UK and 10:00 to 11:00 in Central Europe), or 19:30 IST for a US-morning audience. The first one fits an engineering audience that is based in Europe or India.

**Asset:** `site/assets/quanta-film.mp4` (40 s, 1280 × 720, with sound), uploaded as the post's video. Fallback: `fig-field.jpg` or `og.jpg` as an image.

**Hashtags:** at most three, at the end: `#webgl #generativeart #opensource`

## Post

```
I made a universe that rewrites its own physics, and it runs in a browser tab. Built with heavy help from Claude Code, an AI coding assistant.

Quanta is a field of complex numbers on the GPU. Neural creatures live in it, thirteen constants define its physics, and every ~20 seconds the universe scores how interesting its laws were and mutates the next set from the best so far. A synth turns all of it into music.

What I learned building it:

1. Keep the GPU and the CPU on separate jobs. The field update is a shader. The creatures run on the CPU against a small coarse readback.

2. Pick a fitness function you can explain. Mine multiplies structure, activity and density. It is crude, and it is my taste in disguise.

3. Test the parts you cannot see. The audio engine renders offline, so a test can check the music without a speaker. The same code made the soundtrack of the film.

4. No framework and no build step was a good constraint. About 2,600 lines of JavaScript, about 250 KB with fonts, and it works offline.

5. Be exact about what it is not. It is quantum-inspired, not a quantum simulation, and the page says so.

No sign-up, no tracking, MIT licensed. Links in the first comment. I would like to hear what you would change about the scoring.
```

## First comment

```
Try it: https://quanta-universe.vercel.app/play/
Source: https://github.com/MadaraUchiha-tech/quanta
```

## Counts

Post body: about 1,260 characters. First comment is separate. LinkedIn's post limit is higher, but only the first few lines show before "see more", so the first two lines carry the hook.
