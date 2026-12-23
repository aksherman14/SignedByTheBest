# From mailbox to live site

The tracker is only worth following if it is true, so data is checked before every release.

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

## Step by step

| Step | Starts when | Who | Produces | Gate to pass |
|---|---|---|---|---|
| 0. Research | A sticker is chosen | Sticker verifier, Address researcher | Confirmed sticker and an official address | Each has a source, and the address is public |
| 1. Log | Letters go out or come back | Letter logger | Updated statuses | Every ID is on the checklist |
| 2. Scan | A sticker comes back signed | Scan publisher | Front and back pictures | No address in view, and the signature is untouched |
| 3. Research names | Fans suggest new names | Vote researcher | Approve, reject or unsure, with a source | The owner decides in `/admin/votes` |
| 4. Check | Every push and pull request | `checks` workflow | Pass or a list of problems | Data valid, vote rules pass, site builds |
| 5. Test | Checks pass | Site QA | Pass or problems with pictures | Works on a phone, and totals match the data |
| 6. Publish | The owner merges `dev` into `main` | Netlify | The live site | The home page and one sticker page open |

## When something goes wrong

| What happens | Response |
|---|---|
| A sticker is marked signed without a scan | The check fails and names the sticker. |
| An email or phone number is in the data | The check fails before it can be published. |
| A fan enters a link or a handle | The vote refuses it at once. |
| A letter gets no answer for 180 days | It shows as lost in the mail, automatically. |
| A bad version goes live | Publish the previous deploy again in Netlify. |

## What only a person can do

- Mail the letters.
- Approve names in the vote.
- Merge to `main`.
- Handle payments and donations.

## Run it

Open the repo in Claude Code and ask for an agent by name, for example *"Use letter-logger with tracker.csv."*

```bash
npm run check && npm test && npm run build
```
