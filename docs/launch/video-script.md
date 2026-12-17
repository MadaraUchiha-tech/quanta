# Video scripts

Three pieces: (a) the shot list of the film that already exists, (b) a new 30-second vertical clip, (c) a 60 to 90 second screen-recorded walkthrough with voice-over. Nothing is uploaded anywhere by this kit.

---

> **Ready-made vertical cut:** `docs/launch/media/quanta-vertical.mp4` (1080×1920, 40 s, the same film re-framed with centred captions placed above the platforms' on-screen buttons, loudness normalised for phones) and its cover `quanta-vertical-cover.jpg`. Use it as-is, or record your own clip with the app's Record button as described in part (b).

## (a) The existing 40-second film

File: `site/assets/quanta-film.mp4`. 1280 × 720, 30 frames per second, 40.0 s, H.264 video with AAC audio, 16.3 MB. Poster frame: `site/assets/film-poster.jpg`.

It was rendered frame by frame from the real engine by `tests/capture/film.html`, so the timecodes below are exactly the storyboard in that file. Setup: universe seed 20261216, starting laws are the "Growth Tides" preset, the laws are locked and the automatic evolution is off (so the film's physics changes only where the script changes it), four simulation steps per frame, a 400 × 230 cell grid scaled to 1280 × 720. The field is warmed up before frame one, and 60% of the starting creatures are removed so the first shots are calm.

On screen all the time: the law name in italic at bottom right (it reads like Ψ-7F3A and changes when the laws change). Captions sit at bottom left on a dark gradient and fade in and out over 0.6 s.

| Time | View | On-screen text | Events in the universe | Audio |
|------|------|----------------|------------------------|-------|
| 0.0 to 0.5 s | Fringes | None | Spiral waves already running. | Soundtrack begins. |
| 0.5 to 5.4 s | Fringes | Centred title: "Quanta", then in italic "a universe that rewrites its own physics". The picture is darkened by a 35% veil. Fades in and out over 0.9 s. | Field evolves by itself. | Opening of the score. |
| 5.6 s | Switches to Phase | None | Cut from interference fringes to the colour-by-phase view. | Continues. |
| 6.0 to 11.2 s | Phase | "Every point holds a complex number." / "Brightness is its size, colour is its phase." | 6.2 to 7.52 s: seven vortex strokes painted across the field, one every 0.22 s (at 6.2, 6.42, 6.64, 6.86, 7.08, 7.3, 7.52 s). | Vortices add motion to the field, which the score follows. |
| 11.6 to 17.2 s | Phase | "Creatures with tiny neural brains" / "eat, hunt, breed and evolve." | New species are dropped in (panspermia) at 11.6, 12.2 and 12.8 s, at three places in the field. | Births ring as plucks, per the engine. |
| 17.6 to 23.2 s | Phase | "Entangle two regions and one mirrors the other." / "Measure a region and it collapses." | 17.6 s: a region is entangled, so its far-side mirror copies it. 19.6 s: a region on the right is measured and collapses. | Cosmic events ring as bells and sweeps. |
| 23.6 to 29.2 s | Phase | "Every epoch, the universe" / "rewrites its own laws of physics." | 23.6 s: the laws switch to "Defect Turbulence"; the chronicle message "Epoch 2: physics mutates" is sent and a sweep is triggered. The law name at bottom right changes. 26.8 s: the constants drift. | A sweep at 23.6 s; the key and mode follow the new laws. |
| 29.4 s | Switches back to Fringes | None | The laws switch to "Spiral Vortices". | Harmony shifts with the new laws. |
| 29.6 to 35.0 s | Fringes | "And everything you see" / "becomes music." | 33.0 s: a quantum fluctuation at the middle of the field. | The music is the point of this beat. |
| 35.4 to 40.0 s | Fringes under a veil | End card on a 78% dark veil, fading in over 1 s: "Quanta", then in gold "quanta-universe.vercel.app", then "Free and open source. Runs in your browser." | Field keeps running underneath. | Soundtrack fades out over the last second. |

Audio notes:
- The soundtrack was rendered offline from the same synth the app uses (sound-engine seed 7) and follows the run's own score every half second. Its length is 40 s, 44.1 kHz stereo, with a one-second fade-out at the end.
- The music responds to the events above, but I have not listened to the file frame by frame, so check each beat by ear before you write voice-over or captions that name a sound.
- There is no voice-over and no licensed music, so the film can be uploaded anywhere without a claim on the audio.

Typography in the film: STIX Two Text for the title and captions, Hanken Grotesk for the end card. Both are SIL Open Font License.

Where to use it: native upload on X, LinkedIn and Reddit; the landing page hero link; Product Hunt gallery; Show HN first comment is text only (no video).

---

## (b) New 30-second vertical clip (9:16) for Reels, TikTok and Shorts

Goal: one finger-on-screen demo that makes people ask "what is this?" in the first two seconds, then names the product and the link.

### What you need

- A phone with a recent browser. Open https://quanta-universe.vercel.app/play/ and choose **Enter with sound** (browsers will not play audio until you tap). Turn the phone's volume up and silent mode off.
- The app's own **Record** button saves a clip of up to 20 seconds, with the soundtrack, as a file named like `quanta-Ψ-7F3A.mp4` (Safari and some browsers) or `.webm` (some others; the app picks whatever the browser supports, so convert webm to mp4 for Instagram and TikTok if needed).
- Important: Record captures only the field, with a small "Quanta Ψ-XXXX" watermark at the bottom left. It does not capture the buttons, the laws drawer or your finger. That makes clean footage, but it means you cannot show the dials with it. If you want the dials on screen, use the phone's own screen recording for that part.
- The clip will be the shape of your phone screen (tall and narrow). Crop it to 9:16 and export at 1080 × 1920 in your editor.
- Any editor works: put captions on it in the editor. Do not add a music track. The soundtrack Quanta generates is the audio, and using it avoids copyright claims.

### How to capture, step by step

1. Enter with sound. Let the first epoch run for a minute while you pick a universe you like (Phase view looks best for the hook). You can press the New Big Bang button to roll again.
2. Tap **Record**. A toast says "Recording with sound, up to 20 seconds." Do the actions of Take A below during those 20 seconds. Recording stops by itself at 20 s, or tap Stop.
3. Tap **Record** again for Take B. Do the actions of Take B.
4. The files go to your downloads or your photo library. Check the audio is present by playing them back.
5. Join the takes in an editor, add captions, export.

### Shot list

| Time | Take | Action | On-screen text (white, bold, centred, inside the safe area) |
|------|------|--------|---------------------------------------------------------|
| 0 to 3 s | A, 0:00 to 0:03 | Phase view, field already moving. Do not touch anything yet. | "A universe that rewrites its own physics." |
| 3 to 9 s | A, 0:03 to 0:09 | Vortex tool: drag a slow S-curve across the field. | "Every pixel is a complex number." |
| 9 to 15 s | A, 0:09 to 0:15 | Switch to the Life tool and tap two or three spots. | "Tap to seed species. Tiny neural brains eat, hunt and breed." |
| 15 to 21 s | B, 0:00 to 0:06 | Entangle tool: drag out a region on one side. Then draw inside it. | "Entangle a region and its mirror copies you." |
| 21 to 26 s | B, 0:06 to 0:11 | Switch to the Measure tool and tap the other side so it collapses. Then tap Big Bang. | "Measure it and it collapses. Or start a new Big Bang." |
| 26 to 30 s | End card (edit) | Hold the last frame, slow-fade to the dark Quanta purple (#09081a). | "Quanta" large, then "Free. In your browser." and "quanta-universe.vercel.app" |

Total: 30 s. Pacing: one change every five or six seconds. Leave the music audible at full level; add no voice-over, since the music is the voice.

### Safe areas and platform notes

- Keep text in the middle of the frame, about 150 px in from the sides and roughly the middle 60% vertically. The apps lay buttons, captions and the account name over the top and bottom edges.
- The "Quanta Ψ-XXXX" watermark sits at the bottom left, which may sit under the apps' own captions. That is fine. Do not crop it out if you want it to stay as credit.
- Put the link in the post's caption or bio, not only in the video. Instagram captions do not make links clickable; use the bio.
- Suggested caption: "A universe that rewrites its own physics. Free, in your browser, no sign-up. Link in bio." Hashtags (three to five): `#generativeart #creativecoding #webgl #cellularautomata`.
- Post at 19:30 IST for a US-morning audience (14:00 UTC), or 13:30 IST for a European morning. Use one clip on all three platforms, posted a day apart if you like.

### Two alternative hooks to test

- "I built a universe and let it change its own laws." (text on the first frame)
- "Entangle two regions. One mirrors the other." (open straight on the Entangle shot)

---

## (c) Screen-recorded walkthrough, about 85 seconds, with voice-over

Capture on a desktop browser at 1920 × 1080, window maximised, at https://quanta-universe.vercel.app/play/. Use your system's screen recorder and record the voice-over as a separate track after, reading to the picture. Turn on sound in the app so the music runs underneath at a low level (mix it about 15 dB under the voice). Keep the cursor visible and move it slowly.

Read at an unhurried pace. The voice-over word count is at the end of this section.

| Time | Screen | Voice-over |
|------|--------|------------|
| 0:00 to 0:08 | Gate screen with "Enter with sound" and "Enter silently". Click Enter with sound. The field fades in. | "This is Quanta. Every point on the screen holds a complex number. Brightness is its size, colour is its phase." |
| 0:08 to 0:18 | Vortex tool: drag across the field, leaving trails. | "Nothing is drawn by hand. Spirals and vortices come from one equation running on your graphics card. Drag, and you leave spinning phase behind." |
| 0:18 to 0:30 | Press 2 for the Life tool and click near existing creatures. Cursor follows a few of them. Header counters (creatures, species) change. | "The glowing marks are creatures. Each has a tiny neural network that reads the field. They eat brightness, hunt other species and breed. Drop in a new species and see who survives." |
| 0:30 to 0:40 | Press 5 for Entangle, drag a region. Draw inside it; the far-side mirror copies. Press 3 for Measure and click a region. | "Entangle a region and the far side copies every move. Measure a region and it collapses. These effects are borrowed from quantum ideas, but this is a toy, not a quantum simulation." |
| 0:40 to 0:55 | Press L to open Laws. Hover the equation, click a symbol such as α to jump to its dial. Turn the evolve switch off. Push α and β to opposite signs; turbulence breaks out. | "Open the laws. Thirteen constants define the physics. Tap a symbol in the equation to find its dial. Every epoch the universe scores its own laws and mutates the next set. Turn that off and take the dials yourself. Push alpha and beta apart, and order falls to turbulence." |
| 0:55 to 1:05 | Click a preset such as Chiral Waves. Press V to cycle Phase, Fringes, Probability. | "Start from a preset, or switch the view to fringes or probability." |
| 1:05 to 1:15 | Click Share (toast: link copied). Click Record, wait a few seconds. | "Every universe has a name and a link that recreates it. Record saves a twenty-second clip with the music." |
| 1:15 to 1:20 | Cut to the site end card: "Quanta" and "quanta-universe.vercel.app". | "Quanta is free and open source. Nothing is tracked. Open it in any browser, or find the source on GitHub." |

Notes:
- Before you record, check that the "Share" toast and the "Record" toast appear on your machine and are readable, and that nothing private is visible in the browser window (bookmarks bar, tabs, notifications).
- Some of the voice-over lines mention keys (2, 3, 5, L, V). The on-screen "keys" list is in the app's help dialog (press H). A short pause on that dialog is optional.
- Lower-third captions are optional. If you add them, use the same fonts as the film (STIX Two Text and Hanken Grotesk).
- Subtitles: export an .srt from your editor's transcript. Many viewers watch with the sound off.

Voice-over word count: 208 words across 8 lines, about 83 seconds at 150 words a minute, so the finished walkthrough runs about 85 seconds. Treat the timecodes above as targets and let the picture wait for the voice where they disagree.
