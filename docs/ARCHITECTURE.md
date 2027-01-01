# Architecture

How www.jcady.org is put together, as of January 1, 2027. This repository is public, so this page covers only what the public code and a visitor's browser already show. The diagram is Mermaid and renders on GitHub.

## What it is for

The website of Jeff Cady's ultrarunning coaching: who the coach is, how the coaching works, how to get in touch or sign up, and the sources behind UERA (the free Ultra Event Readiness & Risk Assessment at uera.jcady.org).

## Parts

| File | What it is |
|---|---|
| `index.html` | Home page: about, Substack articles and social links, approach, tools, prices, coach partners, contact form |
| `links.html` | `/links`: one page for social profiles to point to, with every site, account and Facebook page. Its picture is `links-photo.jpg`, cut from `hero-photo-night.jpg`. Social links also stand in `index.html`, in two places |
| `framework.html` | How UERA scores, and a live table of its sources |
| `guide.html` | How to use UERA, for runners and coaches. Its video and pictures (`uera-guide*`) show UERA's screens, so update them when those change |
| `questions.html` | Every UERA question, answer and source |
| `partners.html` | What a branded UERA link is, for coaches |
| `partners-setup.html` | Setup page for branded links. **Not switched on:** it has no setup service behind it and asks coaches to email instead. Search engines are asked to skip it |
| `404.html` | Page not found |
| `theme.css`, `theme.js` | Shared look, light and dark, small icons. See [THEME.md](../THEME.md) |
| `worker.js` | The only server code: answers `/articles.json` with the newest Substack articles |
| `build-site.mjs` | Picks the files to publish and writes the security headers and short addresses |
| `wrangler.jsonc` | Cloudflare settings |
| `robots.txt`, `sitemap.xml`, `llms.txt` | For search engines and AI crawlers |

There is no database and no sign-in, and `worker.js` runs for one address only.

```mermaid
flowchart LR
  subgraph Repo["This repository (main)"]
    SRC["HTML, CSS, images"]
    BUILD["build-site.mjs"]
  end
  CF["Cloudflare: static files for www.jcady.org"]
  WORK["worker.js: /articles.json"]
  SUB["Substack: public feed of jeffreycady1.substack.com"]
  subgraph Browser["Visitor's browser"]
    PAGE["Pages + theme.js"]
  end
  UERA["uera.jcady.org: partner list and logos"]
  RAW["UERA repository: question file (CSV)"]
  FORM["Formspree: contact form, only when sent"]
  PAY["Stripe and TrainingPeaks: links to their own checkout"]
  COUNT["GoatCounter: visit counts"]
  FONTS["Google Fonts"]
  SRC --> BUILD -- "dist/" --> CF --> PAGE
  PAGE -- "reads" --> WORK -- "reads, reused for 30 minutes" --> SUB
  PAGE -- "reads" --> UERA
  PAGE -- "framework and questions pages read" --> RAW
  PAGE -. "visitor sends" .-> FORM
  PAGE -. "links" .-> PAY
  PAGE -.-> COUNT
  PAGE -.-> FONTS
```

## Data

- The site itself stores nothing about visitors. The light or dark choice stays in the visitor's browser.
- The contact form goes to Formspree when the visitor sends it, and from there by email.
- Payments and athlete sign-ups happen on Stripe's and TrainingPeaks' own pages. No card details touch this site.
- GoatCounter counts visits.

Two things are read from the UERA repository while a page is open, so they never need a change here:

- `partners/partners.json` on uera.jcady.org: only coaches with `listed: true`, and only names, links and logos that pass the checks in `index.html`.
- `questions-and-learning-links.csv`: the numbers and tables on the framework and questions pages.

One thing is read from Substack: `worker.js` takes the title, subtitle, date and address of up to 12 articles from the public feed. The feed only holds published articles, so a scheduled one appears after it publishes and never before. Only addresses on `jeffreycady1.substack.com/p/` are passed on, and the page adds them as text, never as HTML. If Substack can't be read, the strip keeps the two articles written in `index.html`. `links.html` shows only the newest one, and nothing if it can't be read.

## Build and deploy

A push to `main` goes live by itself: Cloudflare runs `node build-site.mjs`, then deploys `dist/`. Pushes to other branches build nothing.

`build-site.mjs` needs no packages. It:

1. copies only public file types into `dist/`. Documents, scripts and anything in `docs/` stay off the website.
2. works out a hash for every inline script and writes a content security policy that allows those and nothing else.
3. writes the other security headers and the short addresses (`/framework` for `framework.html`).
4. **stops if a page links to a local file that isn't published.** The site then stays on its last good version.

To check a change first: `node build-site.mjs`, then open `dist/`.

**A new outside script, image source, form or data source is blocked by the browser until it is added to the policy in `build-site.mjs`.** This is the most common reason that something works in a local file and not on the site.

## Undo a change

Revert the commit on `main` and push. The site is rebuilt from the earlier files. The repository is the only copy that matters, because nothing is stored on the site.

## Costs and limits

Cloudflare's free plan. Static files don't count toward its limit; each visit to the home page or `/links` can run `worker.js` once, which counts toward the account's 100,000 free requests a day. If that runs out, the strip shows the articles written in `index.html`. Formspree and GoatCounter have their own limits, and Stripe and TrainingPeaks charge their own fees.

## Known gaps

- There are no automated tests besides the build's link check.
- `partners-setup.html` waits for its setup service. Until then branded links are set up by hand, as described in the UERA repository.
- If GitHub can't be reached, the tables on the framework and questions pages don't fill in.
- The number of UERA questions is counted live on the framework page, but may also be written out in text elsewhere, so check the text when questions are added.
