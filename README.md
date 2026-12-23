![Signed by the Best](.github/assets/banner.webp)

# Signed by the Best

[![checks](https://github.com/aksherman14/SignedByTheBest/actions/workflows/checks.yml/badge.svg)](https://github.com/aksherman14/SignedByTheBest/actions/workflows/checks.yml) ![Astro](https://img.shields.io/badge/Astro-0B0D1F?logo=astro&logoColor=white) ![three.js](https://img.shields.io/badge/three.js-0B0D1F?logo=threedotjs&logoColor=white) ![Agents](https://img.shields.io/badge/AI%20agents-6-F2C14E)

![TypeScript](https://img.shields.io/badge/TypeScript-0b0d1f?logo=typescript&logoColor=white) ![Netlify](https://img.shields.io/badge/Netlify-0b0d1f?logo=netlify&logoColor=white)

A father and son are mailing every Panini World Cup 2026 sticker to the players for an autograph, one envelope at a time. This site tracks the whole project.

**[Visit the live site](https://dazzling-travesseiro-2db933.netlify.app/)**

## At a glance

| | |
|---|---|
| **The problem** | A father and son are mailing World Cup stickers to players, and every letter needs tracking. |
| **What this does** | Shows each sticker's status, a gallery of signed ones and a fan vote. |
| **The team** | 6 agents that research, record and check |
| **What keeps it safe** | Tests check the data and the vote on every change. |
| **Who decides** | The owner approves names and merges the site. |
| **Proof** | The [live site](https://dazzling-travesseiro-2db933.netlify.app/), with over 1,000 pages |

## Features

- **Live tracker** for every team and player sticker, with a status for each letter.
- **Signed gallery** with holographic cards, front and back scans.
- **Fan vote** on who gets the next copy of each special sticker, with name checking and a review queue.
- **3D hero** built with three.js.
- **Mostly static:** over 1,000 pages generated from JSON, with two small serverless functions for voting.

## Screens

| | |
|---|---|
| ![Live tracker](.github/assets/tracker.webp)<br>**Live tracker** | ![Signed gallery](.github/assets/gallery.webp)<br>**Signed gallery** |
| ![Team page](.github/assets/team.webp)<br>**Team page** | ![Fan vote](.github/assets/vote.webp)<br>**Fan vote** |

## Built and run with AI agents

I set the idea, data and design direction, and a Claude coding agent built the site with me. The commit history shows the changes it co-wrote. Research agents have checked the stickers and mail addresses since September 2026. I added the other four on December 22, 2026.

![Six agents in three stages: research, record and check](.github/assets/agents.webp)

| Agent | Role | Not allowed to |
|---|---|---|
| [Address researcher](.claude/agents/address-researcher.md) | Finds the official fan-mail address of each player's current club or federation | Look for a home address, or invent a missing one |
| [Sticker verifier](.claude/agents/sticker-verifier.md) | Matches every sticker to the printed album, so no letter is wasted | Invent a sticker number |
| [Letter logger](.claude/agents/letter-logger.md) | Updates the tracker when letters go out or come back | Publish an address, or guess a date |
| [Scan publisher](.claude/agents/scan-publisher.md) | Adds front and back scans of signed stickers to the gallery | Retouch a signature, or call it certified |
| [Vote researcher](.claude/agents/vote-researcher.md) | Checks that names fans suggest are real, relevant and living people | Approve a name, or look up a home address |
| [Site QA](.claude/agents/site-qa.md) | Tests pages, totals and the vote before release | Edit the site, or vote on the live page |

### From mailbox to live site

```mermaid
flowchart TD
    K[Sticker verifier] --> AR[Address researcher]
    AR --> OW[Owner mails<br/>the letters]
    OW --> L[Letter logger]
    L -->|signed| S[Scan publisher]
    F[Fans suggest names] --> V[Vote researcher]
    V --> A{{Owner approves<br/>each name}}
    A --> W[(Vote results)]
    L --> D[dev branch]
    S --> D
    D --> C{{Checks<br/>data, vote rules, build}}
    C -->|fail| L
    C -->|pass| Q{{Site QA}}
    Q -->|problem| S
    Q -->|pass| O{{Owner merges}}
    O --> N[Netlify publishes]
```

[Every step, gate and failure in detail](docs/workflow.md)

## Run locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
npm run check    # checks the sticker data
npm test         # checks the fan-vote rules
```

## Updating the data

All content lives in `src/data/` and `src/config.ts`. Edit, commit, push. Netlify rebuilds automatically.

| File | What it holds |
|---|---|
| `src/config.ts` | Totals, social links, Stripe payment links, prices |
| `src/data/stickers.json` | One entry per sticker: status, dates, sponsor, signed image |
| `src/data/teams.json` | National teams (code, name, flag emoji) |
| `src/data/episodes.json` | Episodes (YouTube ID, Instagram link, summary) |
| `public/signed/` | Scans of signed stickers (reference as `/signed/FILE.jpg`) |

**Sticker statuses:** `unknown` (not logged yet), `not_sent`, `mailed`, `resent`, `signed`, `unsigned`.
Letters still `mailed`/`resent` after 180 days show as **Lost in the mail** automatically.

### The checklist

All 48 teams (864 base player stickers + 118 Update-set stickers) come from
`scripts/checklist/`. To rebuild after editing those files (keeps your statuses, scans and supporters):

```bash
python3 scripts/build-checklist.py
```

Team logos (#1) and team photos (#13) are left out since they can't be mailed to a player.

### Import from a spreadsheet

Export your tracking sheet as CSV with these headers:

```
id,status,sent,returned,club,image
```

Then run:

```bash
npm run import:csv -- path/to/tracker.csv
```

## Payments (Sponsor / Adopt)

Create three Stripe Payment Links ($4 sponsor, $4 adopt, $60 team) and paste them into `PAY` in `src/config.ts`.
Each button passes the sticker ID as `client_reference_id`, so you'll see which letter a payment is for in Stripe.
Then add the sponsor's name to that sticker in `stickers.json`.

## Donations form

Uses Netlify Forms (no backend). Submissions appear in Netlify → Site → Forms → `donate`.
Turn on email notifications there. Never publish a shipping address on the site.

## Deploy to Netlify

1. Netlify → Add new site → Import from GitHub → `aksherman14/signedbythebest`
2. Build settings are read from `netlify.toml` (build `npm run build`, publish `dist`)
3. Domain: Site settings → Domain management → Add `signedbythebest.com`

## Fan vote (FWC specials)

`/vote` lets fans pick who gets the next copy of each FWC special sticker.

- Candidate lists live in `src/data/fwc.json` (`names`, `featured`; `pool: ["album"]` = any player in the album, `["album:USA"]` = that team's players). Double-check legends are still alive before mailing.
- Typed names are checked: exact match counts, close matches get "Did you mean…?", unknown names go to a review queue (never shown publicly), links/junk are rejected. One vote per person per sticker.
- Votes are stored in Netlify Blobs (no database). Runs on Netlify Functions in `netlify/functions/`.
- **Review queue:** set an `ADMIN_TOKEN` environment variable in Netlify (Site configuration → Environment variables), then open `/admin/votes` and paste the token.

## Social links

Paste your profile URLs into `SOCIAL` in `src/config.ts` (Instagram, YouTube, TikTok). Icons appear in the header and footer automatically.

## Deploying

Work happens on the `dev` branch. Netlify only builds `main`, so merge `dev` → `main` when you want the live site updated.
