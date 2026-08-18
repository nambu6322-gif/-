# CLAUDE.md

Guidance for Claude Code and other AI assistants working in this repository.

## Repository

- Remote: `nambu6322-gif/-` (the repository name is the single character `-`)
- Contents: a self-contained HTML tool, `breadboard-editor.html`, plus an
  unrelated drop-in feature under `timetable/`. They share nothing but the
  repository — see `timetable/README.md`, and everything else in this file
  describes the breadboard editor only.

Do **not** rename `breadboard-editor.html`. The published Artifact is keyed by
that file path — a different path claims a new Artifact URL, and the circuits
users have drawn live in `localStorage` on the old URL's origin, where a
renamed deploy could no longer reach them.

## Git workflow

- Work happens on feature branches, not directly on the default branch.
- Automated/assistant branches use the `claude/<short-description>-<suffix>`
  naming pattern, e.g. `claude/claude-md-documentation-goxz39`.
- Push with `git push -u origin <branch-name>`.
- Retry pushes only on network failure, with exponential backoff (2s, 4s, 8s,
  16s). Do not retry on rejected/non-fast-forward errors — investigate instead.
- Open a pull request only when explicitly asked.
- Never push to a branch other than the one you were assigned.

## Project structure

```
breadboard-editor.html   전체 도구 (HTML + CSS + JS 한 파일)
vercel.json              정적 배포 설정 (루트를 편집기로 넘긴다)
README.md                열어 보기 · 배포 안내
timetable/               석현석현이 앱(seokhyun.vercel.app)에 붙일 반 시간표.
                         이 저장소의 편집기와는 무관하다 — timetable/README.md 참고
```

There is no build step, no dependency manifest, and no framework. The file is
opened directly in a browser, published as an Artifact, or served as a static
file by any host. It must stay self-contained: a strict CSP blocks every
external host, so no CDN scripts, no webfont links, no remote images.

The page runs in two worlds and must keep working in both. Inside the Artifact
viewer, `window.claude` exists and saving goes through the `downloads`
capability. Served as an ordinary site, there is no `window.claude` and saving
goes through a blob URL and `<a download>`. `offerFile()` picks between them —
crucially, it never falls back to `<a download>` when `claude.use` exists,
because the viewer sandbox makes such links inert and the page would report a
save that never happened.

## Development workflow

Open it:

```
xdg-open breadboard-editor.html      # 또는 브라우저로 파일을 직접 연다
```

There is no test runner. Changes are verified by driving the page with
Playwright (installed globally at `/opt/node22/lib/node_modules/playwright`,
Chromium at `/opt/pw-browsers`). A check should assert, at minimum: zero
console/page errors, both colour schemes, and no horizontal overflow on
`document.documentElement` at desktop and mobile widths.

```js
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
```

Two traps when scripting the page:

- The board is wider than the viewport. Call `scrollIntoView` on a target
  element before reading `getBoundingClientRect()`, or clicks land on a panel.
- Synthetic `PointerEvent`s have no active pointer, so `setPointerCapture`
  throws. Drive drags with `page.mouse` instead.

## Conventions

- **Korean is the UI language.** Labels, hints, and comments in the file are
  Korean; keep new ones consistent.
- **Board-relative vs app-relative colour.** The breadboard substrate stays
  cream in *both* themes. Anything drawn on it (component bodies, label halos,
  pin handles) must use `--part-body` / `--board` / `--net`, never `--surface`
  or `--accent` — those are app-chrome tokens and invert with the theme, which
  makes parts unreadable on the board.
- **Themes are token-level.** Light lives on bare `:root`; dark redefines the
  same tokens under both `@media (prefers-color-scheme: dark)` guarded with
  `:root:not([data-theme="light"])` and `:root[data-theme="dark"]`. Never
  declare a colour only inside a media or `[data-theme]` block.
- **Wire colours are content, not chrome.** `WIRE_COLORS` encodes circuit
  sections (red power, blue input, green mid, purple output) and stays fixed
  across themes.
- **Rendering is split for a reason.** `renderCanvas()` redraws only the
  dynamic SVG layers; `render()` also rebuilds the side panels. Drag and hover
  handlers must call `renderCanvas()` — a full `render()` per pointer event
  rebuilds ~2,500 nodes and stutters.
- **Holes and nets.** A hole id is `<row><col>` (`G22`, `TP1`, `BN60`).
  `baseNet()` gives the strip/rail a hole belongs to; jumper wires — and only
  jumper wires — union those nets in `buildNets()`.
- **Mutations go through `commit()`** so undo/redo and autosave stay correct.
  Writing to `state.doc` directly skips the history stack.
- **`STORE_KEY` is live user data.** Circuits people have drawn live in
  `localStorage` under `breadboard-editor/v1`, on the published artifact's
  origin. Never rename that key, and only extend the stored shape
  (`{doc, checked, dirty}`) additively — `load()` must keep opening documents
  written by every earlier version. `.bak` holds one prior generation and
  `.slots` holds named saves; when quota runs out, `save()` sheds those two
  before it gives up on the main record, and surfaces a banner rather than
  failing silently.
- **Export must inline computed style.** The on-screen board takes its colours
  from CSS custom properties and its type from classes, neither of which
  survives being lifted out of the document. `serializeBoard()` walks the
  clone, writes resolved values as presentation attributes, drops the editing
  layers, and paints an explicit white ground. Skipping that step is what
  makes an exported diagram come out solid black.

## Artifact runtime

The page is published with the `downloads` capability
(`capabilities: {downloads: true}`) and reaches it through
`await claude.use("downloads")`, which resolves `null` when the viewer cannot
grant it — every save path needs a fallback rather than a hidden button.

- Base extension allowlist: `gif png jpg jpeg webp mp4 webm txt json md`.
- Extended, may be disabled per view: `docx pptx epub csv ttf html svg` —
  `.svg` can fail with `extension_not_enabled`, so offer `.png` instead.
- **`.pdf` is on neither list.** PDF only happens through `window.print()`.
- Never offer a file through `<a download>` or a script-driven save; the
  viewer sandbox makes those inert.

## Notes for AI assistants

- Verify before asserting. Claims about "how things are done here" must come
  from files you have actually read.
- Keep this file accurate. When you change the code, update the relevant
  section in the same change rather than leaving it stale.
