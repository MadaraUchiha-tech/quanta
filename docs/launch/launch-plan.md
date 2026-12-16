# Launch plan, T-7 to T+7

Nothing in this plan is automatic. Every post is a draft that you review and publish yourself.

**T0 (launch day) should be a Tuesday.** Tuesday to Thursday are the usual best days for Hacker News and Product Hunt. Today is Wednesday 16 December 2026. The last two weeks of December are a holiday lull in the US and Europe, with fewer people reading and many newsletters on break. I suggest **T0 = Tuesday 5 January 2027**, which makes T-7 = Tuesday 29 December. If you want to go sooner, use Tuesday 12 January or later; do not squeeze it in before Christmas. Every day below is given as T±n with the weekday for 5 January.

**All times are IST (UTC+5:30), with the reason.** In winter, US Eastern is UTC−5 and US Pacific is UTC−8. So 08:30 to 09:30 US Eastern is 19:00 to 20:00 IST, and Product Hunt's day start (00:01 Pacific) is 13:31 IST. Check the clock change dates in March if you shift the plan later; the offsets change when the US moves to summer time.

**Principles**
- One main thing per day, and be there for it. Each launch needs you to answer comments for hours.
- Never ask for upvotes, stars or shares in public or in private. Ask friends to try it and tell you what broke.
- Tell the truth about what it is. It is quantum-inspired, not a quantum simulation.
- Every platform gets its own text and its own angle. Do not paste one post everywhere.
- Fix what people find before you post the next one.

---

## Before launch

### T-7, Tue 29 Dec: freeze and verify
- Open https://madarauchiha-tech.github.io/quanta/ and https://madarauchiha-tech.github.io/quanta/play/ on desktop Chrome, Firefox and Safari. Watch the film on the landing page.
- Test on at least one iPhone (Safari) and one Android phone (Chrome), and one older or cheaper phone if you can get one. Test Sound, Record, Share, Save image, and installing it as an app. Test offline: open once, switch on airplane mode, reopen.
- Test the unsupported path: open it in a browser with hardware acceleration off to see the "This browser can't run the universe" screen.
- Check the link previews (see the README checklist). Check the press page at https://madarauchiha-tech.github.io/quanta/press/ loads and its asset links work.
- Check the GitHub repo front page: description, topics, a social preview image (use `site/assets/og.jpg`), the README's first screen, the licence file, and that CI is green.

### T-6, Wed 30 Dec: assets
- Make the 30-second vertical clip (see `video-script.md`, part b).
- Export a copy of the film that you upload natively to X, LinkedIn and Reddit (the file in `site/assets/quanta-film.mp4` is already the right shape: 1280 × 720, 40 s, 16.3 MB).
- Prepare alt text (it is in `x-thread.md`).

### T-5, Thu 31 Dec: soft launch to friends (round 1)
- Send the link to 5 to 10 people, mixed devices: iPhone, Android, Windows, Mac, a Linux user if you know one. Use a personal message, not a broadcast.
- Ask for three things: does it start, how did it feel on your device, what was confusing. Ask for browser and device when something breaks.
- Do not ask them to post, star or vote.
- Suggested message: "I've made a thing and I'd like you to break it before anyone else sees it. It is a universe that rewrites its own physics: https://madarauchiha-tech.github.io/quanta/play/ . Choose 'Enter with sound'. If anything is slow, hot, broken or confusing, tell me your phone or laptop and browser."

### T-4, Fri 1 Jan: fix, lurk
- Fix what round 1 found. Note anything you will not fix, with a one-line reason, so you can answer it later.
- Read the rules of every subreddit on the list. Spend ten minutes on each commenting usefully on others' posts, so your account is not a stranger there.
- Read the Show HN page and the Product Hunt launch guide.

### T-3, Sat 2 Jan: soft launch (round 2), clips
- Send to another small group, this time people you do not know as well: a Discord or Slack you are already in, with each community's rules respected, or a few acquaintances in creative coding or graphics.
- Record two or three Quanta universes you like with the Record button, in case a post needs a fresh clip.

### T-2, Sun 3 Jan: rest and prepare
- Read through every file in this kit one more time with fresh eyes. Replace the placeholders (marked in square brackets) and the "next features" line in the Product Hunt FAQ.
- Create the Product Hunt draft and schedule it for T+1 at 00:01 Pacific. Add the gallery in order, the topics and the maker comment.

### T-1, Mon 4 Jan: last checks
- Note the baselines: GitHub stars, forks and open issues. You will compare later.
- Confirm CI is green and Pages is serving the latest build. Do not push changes tomorrow unless something is broken.
- Charge your phone, clear tomorrow evening and the next day for comments. Sleep.

---

## Launch week

### T0, Tue 5 Jan: Show HN and X
- **19:00 IST (08:30 US Eastern).** Submit the Show HN (see `show-hn.md`). Post the maker's first comment at once.
- **19:30 IST.** Post the X thread (see `x-thread.md`) from your account, with the film on post 1.
- **19:00 to 23:30 IST.** Stay on HN and X. Answer every comment with something specific.
- Do not post anywhere else today.
- At the end of the day, write down the problems people found and open GitHub issues for them.

### T+1, Wed 6 Jan: Product Hunt and r/InternetIsBeautiful
- **13:31 IST (00:01 Pacific).** The Product Hunt page goes live (scheduled at T-2). Post the maker's first comment (see `product-hunt.md`). Answer every comment through the afternoon and evening.
- **19:00 IST.** Post to r/InternetIsBeautiful (see `reddit.md`, item 1), a link post that needs no further work from you beyond a first comment.
- Tell people the Product Hunt page exists if you like (friends, a newsletter you write, your own accounts), but do not ask for votes.

### T+2, Thu 7 Jan: LinkedIn, r/creativecoding and the physics modmail
- **14:30 IST.** Publish the LinkedIn post (see `linkedin.md`) with the film attached. Put the links in the first comment.
- **19:00 IST.** Post to r/creativecoding with the film uploaded natively (`reddit.md`, item 2).
- Send the modmail to r/Physics (draft in `reddit.md`, item 8). Do not post there unless they say yes.

### T+3, Fri 8 Jan: r/generative, newsletters
- **19:00 IST.** Post to r/generative (video upload, `reddit.md`, item 3).
- Morning IST: submit Quanta to the sites and newsletters listed below. Use each one's own submission form or tip link, one short message each, with the link and the film.
- **19:30 IST.** Standalone X post A (a shared universe), see `x-thread.md`.

### T+4, Sat 9 Jan: r/proceduralgeneration, triage
- **19:00 IST.** Post to r/proceduralgeneration (video upload, `reddit.md`, item 4). Weekend traffic is different from weekday traffic; if it feels quiet, that is the day, not the post.
- Spend an hour on GitHub issues: label them, answer them, close duplicates.

### T+5, Sun 10 Jan: quiet day
- No new posts. Reply to anything open. Write down what people asked for most.
- **19:30 IST.** Standalone X post B (try Entangle), optional.

### T+6, Mon 11 Jan: r/WebGL, the vertical clip
- **19:00 IST.** Post to r/WebGL (`reddit.md`, item 5).
- **19:30 IST.** Publish the 30-second vertical clip to Reels, Shorts and TikTok (`video-script.md`, part b), one platform a day if you prefer, with the same caption. The link goes in your bio.

### T+7, Tue 12 Jan: r/cellular_automata, review
- **19:00 IST.** Post to r/cellular_automata (`reddit.md`, item 6).
- **19:30 IST.** Standalone X post C (how it is built).
- Write down what happened: what worked, what did not, what people asked for. Decide whether to do a second wave: r/alife (about T+9, `reddit.md`, item 7), a "how I built it" write-up on a blog or dev.to, and a Show HN follow-up only when there is something genuinely new.

---

## Where to send it

Only well-known sites. For each, find the current submission form or tip link on their own website. Do not email addresses you found elsewhere, and do not guess an address. Read what they say they accept before sending.

| Where | What it is | How |
|-------|------------|-----|
| Creative Applications Network | Long-running site on art, design and code | Use the submission or tips form on their site |
| Codrops | Front-end and creative-web tutorials and collective | Look for their contact or submit-a-link route |
| JavaScript Weekly | Weekly JavaScript newsletter | Use their "submit a link" or contact route on the site |
| Frontend Focus | Weekly front-end newsletter from the same publisher | Same as above |
| Hacker Newsletter | Weekly digest of Hacker News's best | Items come from HN, so a good Show HN is the route; you do not submit |
| Chrome Experiments | Showcase of web experiments | Check whether it still accepts submissions before you spend time; use its submit form if it does |
| The Coding Train community | Daniel Shiffman's creative-coding community | Look for its official community spaces, read the rules, and share only where a showcase is welcome |

If any of these has a rule against self-submission, respect it and skip it.

---

## What to measure

- **GitHub stars, forks, issues and discussions.** Record the number before launch and note it each evening of launch week.
- **GitHub's own traffic page** for the repository (Insights, then Traffic) shows views, unique visitors, clones and top referrers for about the last 14 days. It covers the repository, not the Pages site. Take a screenshot each day because it only keeps a short window.
- **Platform numbers** you can read yourself: Hacker News points and comments, Product Hunt upvotes and comments, Reddit score and comment count, and X and LinkedIn impressions from the platforms' own analytics.
- **Pages traffic is not tracked.** The app has no analytics by design, so there is nothing to tell you how many people opened it, or on which devices. That is a deliberate trade, and the site says so ("No sign-up, no tracking").
- **If you want visitor counts later**, privacy-friendly options exist that do not use cookies: a cookieless hosted counter such as GoatCounter or Plausible, a self-hosted one such as Umami, or Cloudflare's web analytics if the site were ever served through Cloudflare. I have not added any of them and have not changed any code. If you do add one, change the privacy lines on the landing page, in the app's entry screen and in the README at the same time, because they currently say there is no analytics.
- **Qualitative signals count most**: which questions people ask, which device failed, what they made, which screenshot they shared. Keep a running list in a text file.
- Decide in advance what would make you carry on, so that you judge the launch by your own goal and not by someone else's numbers.

---

## Responding to feedback

- **Reply fast and in your own voice.** For the first six hours after each post, check for comments at least every 15 minutes. Say thanks only once; be useful after that.
- **Bug reports.** Ask for device, OS, browser and what happened. Open a GitHub issue yourself if the person will not, quote their report, and link it back in your reply.
- **Feature requests.** Say "that is a good idea" only if you mean it. Collect them in one GitHub issue or discussion called "Ideas" and link to it instead of promising anything.
- **Criticism.** If it is right, agree and say what you will change or why you will not. If it is a misunderstanding, answer once, kindly, with the fact. Do not argue with anyone who is not arguing in good faith, and do not reply to insults.
- **"Is this AI-made / is it original?"** Answer plainly. Say what you built and what you borrowed. Credit Ginzburg–Landau and Lenia.
- **Moderators.** If a mod removes or edits a post, thank them and follow the rule. Do not repost.
- **Security or privacy concerns.** Take them seriously; point to the code, which is open, and to the fact that there is no server.
- **Rest.** Take breaks. A calm answer an hour late beats an angry one at once.

---

## Risks and prepared answers

| Risk | What it looks like | Prepared answer or action |
|------|--------------------|---------------------------|
| **WebGL2 not available on some devices** | "Black screen", or the "This browser can't run the universe" page, on old phones, older browsers, or with hardware acceleration off | "Quanta needs WebGL2 with float render targets. Recent Chrome, Edge, Firefox and Safari (iOS 15 and later) have it. If you are on one of those, check that hardware acceleration is switched on. If it still fails, tell me your device and browser and I will open an issue." Have the film on the landing page as the fallback so such visitors still see something. |
| **Phones get hot or the battery drains** | "My phone is warm" | "It runs a GPU simulation continuously, so a phone will warm up like with any game. The grid is smaller on phones. Pause (the pause button) stops the simulation, and the speed button slows it down. I have not measured battery use, so tell me your phone and how long you ran it." Do not claim a measurement you have not made. |
| **Audio does not start** | "No sound" | "Browsers do not allow sound until you tap. Choose 'Enter with sound' on the first screen, or press S. On iPhone check that the silent switch is off and the volume is up." |
| **Record does not work in some browsers** | The app shows a message that recording is not supported | "Recording needs the browser's MediaRecorder support. It works in recent Chrome, Edge, Firefox and Safari 14.1 and later (the app says this). If it does not work for you, use your system's screen recorder instead." |
| **"It's not real quantum physics"** | Comments in HN, r/Physics, X | Agree first: "Right, and the page says so. It is quantum-inspired: complex amplitudes, interference, and effects borrowed from quantum ideas, in a cellular automaton. There is no Hilbert space or unitary evolution. Ginzburg–Landau is a classical model. I call it quantum-inspired for that reason, and I would be glad to hear how to word it better." Never defend it as real quantum mechanics. |
| **"It's just a screensaver / a toy"** | Dismissal | "It is a toy, and I like it that way. The part I find interesting is the universe scoring and mutating its own laws, and I would like ideas for a better score." |
| **"Prior art: Lenia, CGLE demos, Conway"** | Replies naming earlier work | Thank them and agree. "Yes, the growth term comes from Lenia and the equation is a textbook one. If you know a closer project, send me a link and I will credit it." |
| **A post is removed for self-promotion** | Reddit or HN | Do not argue or repost. Read the rule, thank the mod, and wait. Spend more time in that community before the next try. |
| **Little traction** | Few upvotes on the day | A single post's result says little. Leave it, fix what you learned, and try the next channel. Do not ask for votes and do not delete and repost. |
| **A real bug in the live site during launch** | Reports of the same failure | Fix it, push, and reply to each reporter. Pages redeploys through CI. Make sure the service worker does not keep serving an old build: check that a fresh load gets the fix. |
| **Someone says it collects data** | "Is it spying?" | "No server, no account, no analytics, no cookies. Everything runs on your device. The code is open: https://github.com/MadaraUchiha-tech/quanta" |
