# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is a study repository (`claude_fundamentos`) in the `jornada-de-dados` learning path. The current planned deliverable is a browser-based Snake game, specified in [.llm/prd.md](.llm/prd.md).

## Stack

- **Language/runtime**: Vanilla JavaScript + HTML/CSS, runs in the browser (no build step, no bundler)
- **Environment**: Python venv is present but the app itself is pure frontend

## Product Requirements (from `.llm/prd.md`)

- Classic Snake gameplay
- Light color palette
- High-score (maximum points) leaderboard
- Speed increases on level change

## Running the app

Open the main HTML file directly in a browser (no server required for a vanilla JS/HTML project). If a local dev server is needed, use Python's built-in one:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080` in the browser.
