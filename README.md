# CoachJeff: www.jcady.org

The website of Jeff Cady's ultrarunning coaching: who the coach is, how the coaching works, what it costs, how to get in touch, and the sources behind [UERA](https://uera.jcady.org), the free readiness check for ultras. It is for runners looking for a coach, and for coaches who want a branded UERA link.

**Live site:** https://www.jcady.org (`jcady.org` sends people there)
**How it all fits together:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

It is plain HTML, CSS and a little JavaScript, plus one small piece of server code (`worker.js`) that reads the titles of Jeff's Substack articles. There is no database, no sign-in and no package to install.

## Where to change what

| To change | Edit |
|---|---|
| The coach's story, approach, prices, contact form | `index.html` |
| Links to social accounts | `index.html`, in two places: the Follow Along section and the footer |
| The scrolling Substack articles | Nothing to edit. `worker.js` reads them from Substack's public feed, so a new article shows up within about an hour of publishing |
| How UERA scores | `framework.html` |
| How to use UERA, for runners and coaches | `guide.html` (video `uera-guide.mp4`) |
| UERA's questions, answers, sources and the source table | Not here. They are read live from the question file in the [UERA repository](https://github.com/jeffreycady/Ultra-Event-Readiness-and-Risk-Assessment) |
| The listed coach partners | Not here. `partners/partners.json` in the UERA repository |
| What a branded link is, for coaches | `partners.html` |
| Setup page for branded links | `partners-setup.html`. **Not switched on**, it asks coaches to email instead |
| Colors, fonts, buttons, light and dark | `theme.css`, `theme.js`, explained in [THEME.md](THEME.md). Other jcady.org sites keep their own copies |
| What search engines and AI crawlers read | `robots.txt`, `sitemap.xml`, `llms.txt` |
| Which files are published, and what the browser may load | `build-site.mjs` |
| The Cloudflare address and settings | `wrangler.jsonc` |

## See a change before it goes live

    node build-site.mjs
    python3 -m http.server 8080 -d dist

Then open http://localhost:8080. The article strip shows the articles written in `index.html` there, because `/articles.json` only runs on Cloudflare or with `npx wrangler dev`. The build needs Node and nothing else. It stops if a page links to a local file that isn't published. There are no other tests, so click through the pages you changed.

## Deploy

**A push to `main` goes live by itself.** Cloudflare runs `node build-site.mjs`, then `npx wrangler deploy` (Worker `www-jcady-org`: static files, and `worker.js` for `/articles.json`). A push that changes only `.md` files builds nothing, and pushes to other branches build nothing, so use a branch for work that isn't ready.

A new outside script, image source, form or data source is blocked by the browser until it is allowed in `build-site.mjs`. That is the usual reason that something works in a local file and not on the site.

## Undo a change

1. Find the change in the [list of commits](https://github.com/jeffreycady/CoachJeff/commits/main).
2. `git revert <commit>`, then push. The site is rebuilt from the earlier files.
3. Faster, when the site is broken: in Cloudflare, open the Worker `www-jcady-org`, then Deployments, pick the last good version and choose Rollback. Then do step 2 as well, or the next push brings the problem back.

The site stores nothing, so undoing a change never loses data.

If Cloudflare itself is the problem, GitHub Pages still builds the site from `main`: in Cloudflare's DNS settings for `jcady.org`, set the `www` record to "DNS only". `CNAME` belongs to that way back, so keep it.

## Security

See [SECURITY.md](SECURITY.md).
