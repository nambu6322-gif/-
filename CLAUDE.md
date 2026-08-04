# CLAUDE.md

Guidance for Claude Code and other AI assistants working in this repository.

## Current state of this repository

**This repository is empty.** As of 2026-08-04 it contains no commits on any
branch, no source files, no build configuration, and no CI setup. This file is
the first content added to it.

Everything below marked _TBD_ is a placeholder, not a description of something
that exists. Do not treat those sections as fact, and do not assume a language,
framework, or toolchain has been chosen — none has.

**If you are reading this and the repository now contains code:** this file is
out of date. Analyze what is actually present and replace the _TBD_ sections
with real, verified information. Delete this "Current state" section once it no
longer applies.

## Repository

- Remote: `nambu6322-gif/-` (the repository name is the single character `-`)
- Default branch: not yet created — the first push establishes it

## Git workflow

These conventions are in effect now and apply regardless of what code lands
later.

- Work happens on feature branches, not directly on the default branch.
- Automated/assistant branches use the `claude/<short-description>-<suffix>`
  naming pattern, e.g. `claude/claude-md-documentation-goxz39`.
- Push with `git push -u origin <branch-name>`.
- Retry pushes only on network failure, with exponential backoff (2s, 4s, 8s,
  16s). Do not retry on rejected/non-fast-forward errors — investigate instead.
- Open a pull request only when explicitly asked.
- Never push to a branch other than the one you were assigned.

## Project structure

_TBD — no files exist yet._

When code is added, document here: the top-level directory layout, where entry
points live, and where tests sit relative to the code they cover.

## Development workflow

_TBD — no toolchain exists yet._

When a toolchain is chosen, document the exact commands for:

- Installing dependencies
- Running the project locally
- Running the full test suite, and running a single test
- Linting and formatting
- Building/packaging for release

Record commands verbatim so they can be copy-pasted and run without guesswork.

## Conventions

_TBD — no code exists yet, so no conventions have been established._

When patterns emerge, capture the non-obvious ones here: naming rules, error
handling approach, logging, module boundaries, and anything a newcomer would
otherwise get wrong. Skip anything a linter already enforces automatically.

## Notes for AI assistants

- Verify before asserting. This repository has no history to infer intent from,
  so claims about "how things are done here" must come from files you have
  actually read.
- Keep this file accurate. When you add code, update the relevant section in the
  same change rather than leaving it stale.
- Prefer deleting a _TBD_ section over filling it with speculation. An absent
  section is honest; an invented one is not.
