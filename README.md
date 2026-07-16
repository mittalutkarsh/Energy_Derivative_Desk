# The Desk Manual — U.S. Energy Derivatives

A multi-page static site built from **_Derivatives Trading for the U.S. Energy Sector_**.
Every figure, formula and trade on the site is drawn from that manual — nothing is invented.

## What it is

- **`index.html` — Strategy builder.** Answer a few questions about your view
  (who you are → what you're trading → market → lean → downside → horizon → window)
  and the desk names the play the manual would use, the risk to watch, the
  "information to gather," and writes a **copy-ready research prompt** listing exactly
  the data that confirms or kills the setup.
- **`how-to-use.html`** — how to structure a request and the §12 pre-trade checklist.
- **`sections/…`** — the full manual, one page per section (16 sections + 2 appendices),
  reproduced faithfully with styled formula blocks. Every strategy the builder names
  links back to the section that explains it.

## Structure

```
.
├── index.html            # strategy builder + section map (home)
├── how-to-use.html       # guide
├── sections/
│   ├── section-01.html … section-16.html
│   ├── appendix-a.html   # contract specifications
│   └── appendix-b.html   # glossary
├── assets/
│   ├── styles.css        # design system
│   ├── strategy-data.js  # theses, markets, setups, watch-lists (from the manual)
│   └── app.js            # nav, forward-curve animation, builder engine
└── .nojekyll             # tells GitHub Pages to serve files as-is
```

## Deploy to GitHub Pages

1. Create a repo and push these files to the `main` branch (keep the folder layout).
2. In the repo: **Settings → Pages → Build and deployment → Source: _Deploy from a branch_**,
   branch **`main`**, folder **`/ (root)`**. Save.
3. Your site publishes at `https://<user>.github.io/<repo>/`.

The included **`.nojekyll`** stops GitHub's Jekyll build from touching the files, so the
`assets/` and `sections/` folders (and anything with characters Jekyll dislikes) are
served exactly as written.

## Preview locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(Use a server rather than opening the file directly, so the relative paths and fonts resolve.)

## A note on fidelity

The manual's Section 3 prints the sentence "In symbols:" but the cost-of-carry equation
itself is missing from the source. The site fills that one gap using **the manual's own
forms** — the continuous version as applied in that section's worked example
(`F₀ = S₀·e^((r+u−y)·T)`) and the discrete version it states explicitly
(`F₀ = S₀·(1+r+u−y)^T`) — and labels it as such. Everything else is verbatim from the document.
