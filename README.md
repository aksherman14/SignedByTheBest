# Signed by the Best

Website for the Signed by the Best project: tracking every Panini World Cup 2026 sticker mailed to players for an autograph.

Built with [Astro](https://astro.build) and three.js. Static site, deployed on Netlify.

## Run locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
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

**Sticker statuses:** `not_sent`, `mailed`, `resent`, `signed`, `unsigned`.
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
