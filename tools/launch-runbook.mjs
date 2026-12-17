// Builds docs/launch/RUNBOOK.md: a dated, step-by-step launch schedule where every
// posting step has a one-click link that opens the platform's own form pre-filled
// from the drafts. Nothing is posted automatically: you review and press submit.
// Usage: node tools/launch-runbook.mjs [T0 as YYYY-MM-DD, a Tuesday]   (default 2027-01-05)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const L = (f) => fs.readFileSync(path.join(ROOT, 'docs/launch', f), 'utf8');
const SITE = 'https://quanta-universe.vercel.app/';
const APP = SITE + 'play/';
const REPO = 'https://github.com/MadaraUchiha-tech/quanta';
const t0 = new Date(`${process.argv[2] || '2027-01-05'}T00:00:00Z`);
if (Number.isNaN(+t0)) throw new Error('T0 must be YYYY-MM-DD');
const day = (n) => {
  const d = new Date(+t0 + n * 86400000);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
// encodeURIComponent leaves ( ) ' ! * alone; brackets would end a Markdown link early, so encode them too
const enc = (s) => encodeURIComponent(s).replace(/[()'!*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const blocks = (s) => [...s.matchAll(/```(?:\w+)?\n([\s\S]*?)```/g)].map((m) => m[1].trim());
const link = (label, href) => `[${label}](${href})`;
const xWeighted = (s) => [...s.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].length;

// ── Show HN ──
const hn = L('show-hn.md');
const hnTitle = blocks(hn)[0];
const hnComment = blocks(hn).find((b) => b.startsWith('Hi HN'));
const hnLink = `https://news.ycombinator.com/submitlink?u=${enc(APP)}&t=${enc(hnTitle)}`;

// ── Reddit ──
const rd = L('reddit.md');
const subs = [];
for (const sec of rd.split(/\n## \d+\. /).slice(1)) {
  const name = sec.match(/^r\/(\w+)/)?.[1];
  if (!name || /Physics/.test(name)) continue;
  const [title, body] = blocks(sec);
  const type = (sec.match(/^Type: (.*)$/m) || [, ''])[1];
  const video = /video|upload/i.test(type) && !/Do not upload/i.test(type);
  const linkPost = /^link post/i.test(type);
  const href = linkPost
    ? `https://www.reddit.com/r/${name}/submit?url=${enc(APP)}&title=${enc(title)}`
    : `https://www.reddit.com/r/${name}/submit?selftext=true&title=${enc(title)}&text=${enc(body || '')}`;
  subs.push({ name, title, body, type, video, href });
}
const sub = (n) => subs.find((s) => s.name.toLowerCase() === n.toLowerCase());

// ── X ──
const xt = L('x-thread.md');
const xPosts = blocks(xt);
const xIntent = (text) => `https://x.com/intent/post?text=${enc(text)}`;

// ── LinkedIn / Product Hunt ──
const li = blocks(L('linkedin.md'))[0];
const ph = L('product-hunt.md');
const [phName, phTagline, phDesc] = blocks(ph);

const rows = [];
const step = (n, time, what, how) => rows.push({ n, time, what, how });
step(-7, 'any time', 'Freeze the code. If you can borrow an Android phone, give it the same 10-minute test you gave the iPhone.', 'Fix anything you find, push, and Vercel redeploys.');
step(-7, 'any time', 'Check link previews', `${link('Facebook debugger', `https://developers.facebook.com/tools/debug/?q=${enc(SITE)}`)} · ${link('LinkedIn Post Inspector', `https://www.linkedin.com/post-inspector/inspect/${enc(SITE)}`)}`);
step(-6, 'any time', 'Upload the GitHub social preview (site/assets/og.jpg)', link('Repository settings', `${REPO}/settings`));
step(-6, 'any time', 'Register the site with search engines', `${link('Google Search Console', 'https://search.google.com/search-console/welcome')} (add the URL-prefix property, verify with the HTML tag, submit sitemap.xml) · ${link('Bing Webmaster Tools', 'https://www.bing.com/webmasters')}`);
step(-6, 'any time', 'Awesome lists: check the two open pull requests; answer any maintainer comments', `${link('awesome-cellular-automata #16', 'https://github.com/vovanmozg/awesome-cellular-automata/pull/16')} · ${link('awesome-artificial-life #11', 'https://github.com/jetnew/awesome-artificial-life/pull/11')}`);
step(-5, 'evening', 'Soft launch, round 1: send the app link to 5–10 friends who will tell you the truth', `Copy: "I made a browser toy and would love blunt feedback before I post it anywhere: ${APP} (best with sound and headphones). What confused you?"`);
step(-3, 'evening', 'Soft launch, round 2: a few more people; record one clip on a phone with the Record button', 'See video-script.md, part (b)');
step(-2, 'any time', 'Create the Product Hunt draft and schedule it for T+1 00:01 Pacific (13:31 IST)', `${link('Product Hunt: new product', 'https://www.producthunt.com/posts/new')}. Name: **${phName}** · Tagline: **${phTagline}** · Description in product-hunt.md · Gallery and thumbnail ready in docs/launch/media`);
step(0, '19:00 IST', `Show HN: "${hnTitle}"`, `${link('Open the pre-filled submission', hnLink)}, then post the first comment from show-hn.md straight away. Stay for 4 hours.`);
step(0, '19:30 IST', 'X thread: post 1 with the film uploaded natively (sound on), then posts 2–7 as replies', `Compose by hand (intents cannot attach video): ${link('X composer', 'https://x.com/compose/post')}. Counts: ${xPosts.slice(0, 7).map(xWeighted).join(', ')} of 280.`);
step(1, '13:31 IST', 'Product Hunt goes live (scheduled). Post the maker comment at once.', 'Reply to every comment until about 23:30 IST.');
if (sub('InternetIsBeautiful')) step(1, '19:00 IST', 'r/InternetIsBeautiful link post (read the sidebar rules first)', link('Open pre-filled', sub('InternetIsBeautiful').href));
step(2, '14:30 IST', 'LinkedIn post, links in the first comment', `${link('LinkedIn: share the site', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(SITE)}`)} and paste the text from linkedin.md (${[...li].length} characters).`);
for (const [n, s] of [[2, 'creativecoding'], [3, 'generative'], [4, 'proceduralgeneration'], [6, 'webgl'], [7, 'cellular_automata'], [9, 'alife']]) {
  const r = sub(s);
  if (!r) continue;
  step(n, '19:00 IST', `r/${r.name}${r.video ? ' (upload the film or a clip natively, title below)' : ''}`, `${link('Open pre-filled', r.href)}${r.video ? ' (then attach the video)' : ''}`);
}
step(3, 'any time', 'Newsletters and showcases: submit through their own forms only', 'See launch-plan.md, "Where to send it".');
step(3, '19:30 IST', 'Post the vertical film (docs/launch/media/quanta-vertical.mp4) on Reels, TikTok and Shorts. Caption: "A universe that rewrites its own physics. Free in your browser: quanta-universe.vercel.app"', `${link('TikTok upload', 'https://www.tiktok.com/upload')} · ${link('YouTube Studio (Shorts)', 'https://studio.youtube.com/')} · ${link('Instagram', 'https://www.instagram.com/')}`);
step(5, 'any time', 'Consider awesome-creative-coding (its 2-week wait ended 30 Dec): see awesome-lists.md', link('awesome-creative-coding', 'https://github.com/terkelg/awesome-creative-coding'));
step(5, 'any time', 'X standalone post A (a universe you like, with its share link)', link('Open pre-filled', xIntent(xPosts[7] || '')));
step(7, 'any time', 'Review: what worked, what people asked for; decide on a second wave', 'GitHub stars and traffic: ' + link('repository insights', `${REPO}/graphs/traffic`));

let md = `# Launch runbook\n\nGenerated by \`node tools/launch-runbook.mjs ${process.argv[2] || '2027-01-05'}\` from the drafts in this folder. Regenerate after editing a draft or to move the date.\n\n`;
md += `**Launch day (T0): ${day(0)}.** All times are IST. Every "Open pre-filled" link only opens the platform's own form with the text filled in. Nothing is posted until you read it and press submit yourself, under your own account. Do not ask anyone for upvotes.\n\n`;
md += `## Already done (16 Dec 2026)\n\n`;
for (const d of [
  `Site live at ${link(SITE, SITE)} with robots.txt and sitemap.xml`,
  `GitHub release ${link('v1.0.0', `${REPO}/releases/tag/v1.0.0`)} published`,
  `Listed in awesome-cellular-automata (${link('PR #16', 'https://github.com/vovanmozg/awesome-cellular-automata/pull/16')} merged 17 Dec: "looks awesome!"); ${link('awesome-artificial-life #11', 'https://github.com/jetnew/awesome-artificial-life/pull/11')} awaiting review`,
  'All three pages submitted to Bing, Yandex and Seznam through IndexNow (accepted, HTTP 202)',
  'AI-assistance disclosure added to every first-person draft',
  'Tested: a real iPhone (you), real Safari 27.2 (12/12), and Chrome, Firefox and Safari’s engine on desktop and phone sizes (60/60)',
  'Launch media made: vertical film for Reels, TikTok and Shorts, Product Hunt gallery and thumbnail (docs/launch/media)',
]) md += `- ✅ ${d}\n`;
md += `\n## Schedule\n\n`;
md += `| ✓ | Day | Time | Step | How |\n|---|-----|------|------|-----|\n`;
for (const r of rows.sort((a, b) => a.n - b.n)) md += `| ☐ | T${r.n >= 0 ? '+' : ''}${r.n} ${day(r.n)} | ${r.time} | ${r.what} | ${r.how} |\n`;
md += `\n## Copy you will paste by hand\n\n### Show HN first comment\n\n\`\`\`\n${hnComment}\n\`\`\`\n\n### LinkedIn post\n\n\`\`\`\n${li}\n\`\`\`\n`;
md += `\n## Reddit posts in this runbook\n\n| Subreddit | Format | Title |\n|---|---|---|\n${subs.map((s) => `| r/${s.name} | ${s.video ? 'upload video + title' : /^link/i.test(s.type) ? 'link post' : 'text post'} | ${s.title.replace(/\|/g, '\\|')} |`).join('\n')}\n`;
fs.writeFileSync(path.join(ROOT, 'docs/launch/RUNBOOK.md'), md);

// links.html: the same schedule as one local page of buttons (long pre-filled URLs are unreadable in Markdown)
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const btns = (h) => [...h.matchAll(/\[([^\]]+)\]\((https:[^)\s]+)\)/g)].map((m) => `<a class="b" href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>`).join(' ');
const plain = (h) => esc(h.replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '').replace(/\*\*/g, '').replace(/\s*·\s*/g, ' ').trim());
let html = `<!doctype html><meta charset="utf-8"><title>Quanta launch links</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:980px;margin:32px auto;padding:0 16px;background:#09081a;color:#ede8ff}h1{font-weight:600}table{border-collapse:collapse;width:100%}td{padding:10px 8px;border-top:1px solid #2b2650;vertical-align:top}td:first-child{white-space:nowrap;color:#aaa3cf}.b{display:inline-block;margin:2px 6px 2px 0;padding:5px 10px;border-radius:7px;background:#f5d680;color:#17123a;text-decoration:none;font-weight:600}.n{color:#aaa3cf;font-size:13px}</style>`;
html += `<h1>Quanta launch links</h1><p class="n">Launch day ${esc(day(0))}. Times are IST. Each button opens the platform's own form pre-filled; nothing is posted until you press submit. Generated by tools/launch-runbook.mjs.</p><table>`;
for (const r of rows.sort((a, b) => a.n - b.n)) html += `<tr><td>T${r.n >= 0 ? '+' : ''}${r.n}<br>${esc(day(r.n))}<br>${esc(r.time)}</td><td><b>${esc(r.what.replace(/\*\*/g, ''))}</b><br><span class="n">${plain(r.how)}</span><br>${btns(r.how)}</td></tr>`;
html += `</table>`;
fs.writeFileSync(path.join(ROOT, 'docs/launch/links.html'), html);
console.log(`RUNBOOK.md written: ${rows.length} steps, T0 = ${day(0)}; HN title ${hnTitle.length} chars; ${subs.length} subreddits; X counts ${xPosts.slice(0, 7).map(xWeighted).join('/')}`);
