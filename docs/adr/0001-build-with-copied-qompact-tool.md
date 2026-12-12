# 1. Build with the copied .qompact tool; .vscode/build.js stays for the bundle configs

Date: 2026-12-12

## Status

Accepted

## Context

This repo had several build scripts: `.qompact/DE_buildScript.js` (driven by `build-sources.json`),
`.vscode/build.js` (driven by `build.config.json`, with bundles), and two one-off scripts for klondike
solitaire (`build-solitaire-prod.js`, `build-solitaire-enc.js`). The `.qompact` script is also used in
other repos. GitHub Pages serves this repo as committed, so built files must be in git.

## Decision

- `.qompact/qompact.js` (renamed from `DE_buildScript.js`) is the build tool for every folder with a
  `build-sources.json`. It is copied by hand between repos and kept identical; this repo's settings live in
  `package.json` → `"qompact"`. Its own design decisions are in `.qompact/README.md`.
- `.vscode/build.js` and the two `build.config.json` files (`customElements/define`, `qcode`) stay as they
  are: their bundles are out of scope for qompact.
- Project-specific steps become qompact transform modules next to their source, not options of the tool.
  A transform must be deterministic (an obfuscator gets a fixed seed).
- The klondike solitaire scripts (`build-solitaire-prod.js`, `build-solitaire-enc.js`) are retired, not
  ported: the source had moved to `card-games/klondike-solitaire.js` and no longer matched them.
  `javascript-obfuscator` was removed with them.
- `.qompact/` and the card-games build files are committed: `build-sources.json`, `playing-card.js` with its
  INCLUDE files (`playing-card-svg.js`, `playing-card-methods.js`) and the outputs `playing-card.min.js` and
  `playing-card.full.js`. Each is whitelisted by name in `.gitignore`. There is no CI build: build locally
  (`npm run build`) and commit the outputs.

## Consequences

- A fresh clone can rebuild card-games with `npm install` and `npm run build`.
- Two build systems remain side by side until the bundle configs are migrated or dropped.
- A change to qompact made in this repo must be copied to the other repos by hand, with a new `VERSION`.
