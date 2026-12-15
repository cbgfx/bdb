# Beholden Dungeon Builder

## Phase 9 maintenance findings

- The Tidewell and Shadow Temple room source files each have identical copies in the live dungeon and skill examples. The shared suite tests the example copies, so the copies can drift.
- Room callbacks share mutable `room`, `S`, `anim`, `IMG` and hover globals. Audit context switching and restoration, including resets, delayed callbacks and transitions.
- The project and user-level Claude registrations are junctions to the tracked `.agents/skills` tree. Resolve the canonical location separately and preserve one project tree.
- The full suite sweeps every top-level HTML file in each example folder. Audit test-output isolation before broadening that suite or adding fixtures.

We are creating a reusable framework for generating interactive D&D dungeons as standalone HTML files.

## Background

We successfully created the Shadow Temple of Doubling for my Tarentha campaign in just a few prompts. It contains interactive puzzles, mirrored chambers, linked objects, hidden variables, damage mechanics, animated doors and hidden DM controls.

The attached `dalamere-final.html` is our proof of concept.

We considered building a full-fledged graphical dungeon builder but decided against it. The development time, maintenance and token consumption would compete with my primary software project, Beholden.

## Core philosophy

- This is NOT a standalone software development project.
- This must NOT be integrated into Beholden.
- No graphical editor, backend, database or dedicated server.
- AI generates bespoke interactive dungeons using a reusable framework.
- Every exported dungeon must be a self-contained HTML file that works offline.
- Prioritize creative freedom, visual quality and simplicity.

## Framework requirements

- Beautiful, immersive fantasy dungeon graphics.
- Top-down battle maps with optional 5-foot grids.
- Interactive and draggable objects.
- Linked objects and shared variables.
- Custom puzzle logic and conditional events.
- Animated doors, traps, portals and mechanisms.
- D&D dice rolls and damage mechanics.
- Lighting, particles and atmospheric effects.
- Support for imported graphical assets.
- Fullscreen VTT presentation.
- Hidden DM controls, accessible through Shift+D.
- DM-only solutions, hidden values and puzzle states.
- Manual overrides and individual room resets.
- No accidental exposure of solutions through the player interface.

## Deliverables

1. **BEHOLDEN_DUNGEON_BUILDER_GUIDE.md** — A comprehensive AI instruction file defining our conventions, architecture, visual standards and interaction requirements.
2. **BEHOLDEN_DUNGEON_TEMPLATE.html** — A reusable foundation containing common functionality and presentation components.
3. A lightweight library of reusable mechanisms that grows organically as we create new dungeons.

## Development approach

Start by reviewing the attached Dalamere HTML file. Identify what should become reusable framework functionality and what should remain dungeon-specific.

Do not overengineer this. We are deliberately avoiding building another application.

The ultimate goal is that I can design a dungeon conversationally with ChatGPT, then simply say:

"Build this using Beholden Dungeon Builder."

ChatGPT should generate a complete, visually immersive, playable HTML dungeon following our established standards.

Every generated dungeon should undergo logic validation and, whenever possible, browser testing before delivery.

Let's discuss the framework architecture before writing any code.
