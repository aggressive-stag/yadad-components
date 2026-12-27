# AGENTS.md (components repo)

Rules for any AI coding agent working in the components repository. This repo holds the reference component set for the engine. Read the engine's `ARCHITECTURE.md` in the `yadad` repo (§9 Registry contract and ownership) first.

## Layout

```
components/
  sets/
    base/
      <name>/v1/     one folder per component; list them with `ls sets/base`
    internal/        shared pieces that are not registry entries (`ls sets/internal`)
  registry/
    base.ts          maps each field type, layout piece and widget to exactly one component version
  UPSTREAM.md        source, upstream version and date copied, per component
```

## Hard rules

1. **Implement the contract, never change it.** Components import `@yadad/core` and `@yadad/testing` from the registry (`@yadad/core` is a peer dependency). If the contract is missing something, stop that part and say so in your report.
2. **Every registry entry passes the contract test kit** from `@yadad/testing`: renders with fixture options, emits the right JSON type on change, shows an error, passes axe.
3. **Versions live side by side.** A major upstream change means a new `vN` folder. Never edit an older version in place to track upstream. Switching versions is a one-line change in `registry/base.ts`.
4. **Attribution.** Copied or adapted code keeps its upstream license header and a source link, and gets a row in `UPSTREAM.md` (component, source URL, upstream version, date copied, notes).
5. **Accepted dependencies** are Radix (or React Aria / Base UI) for behavior primitives and TanStack Table / Virtual for tables. Anything else needs an engine-repo RFC.
6. **Styling is configurable by the host** (engine DECISIONS.md D15):
   - Read theme tokens (`--yadad-*` CSS variables from `@yadad/theme`). No hard-coded colors, spacing, radii or fonts.
   - Expose per-component variables that default to tokens, e.g. `--yadad-input-border: var(--yadad-color-border)`.
   - Give every rendered element a stable `data-part` (`data-part="input"`, `"label"`, `"error"`); hosts style against these, so renaming one is a breaking change.
   - Put all CSS in `@layer yadad.components` so unlayered host CSS always wins.
   - Plain CSS only: no Tailwind or other build-time CSS tooling. The repo ships pre-built CSS that hosts may import or skip.
7. **One component (one folder) at a time**, landed with its registry line and `UPSTREAM.md` row.
8. **Personal and work-specific notes go in `*.private.md` files** (gitignored, never committed). This covers employer or work-app names, clients, sign-off questions, and anything personal. Tracked files describe these generically and must not quote or summarize `*.private.md` content.

## Landing and releasing

You land and release your own work. Nobody reviews or merges it for you.

- Commit straight to `main` and push (`origin` pushes to GitHub and the GitLab mirror together). Run `pnpm typecheck && pnpm test && pnpm build` before pushing. No PRs, no review requests. With several agents at once, use a worktree under `.worktrees/`, rebase on `origin/main` and push `HEAD:main` (fast-forward only, never force-push).
- **Where the gate runs:** the GitLab jobs `test` and `gallery` in `.gitlab-ci.yml`, on every push to every branch of the mirror (`https://gitlab.base-camp.dev/yadad/yadad-components`), against the engine's `main`: `test` is typecheck, test and the stylesheet build; `gallery` is every check in `gallery/check/`, in Chromium, against the built gallery. `release` runs only on `main` and only after both are green. GitHub Actions cannot reach the LAN-only registry, so its workflow is switched off (`gh workflow disable CI`, 2026-11-12, owner's decision); the file stays for the day the registry is public. Read results without a token: `curl -s 'https://gitlab.base-camp.dev/api/v4/projects/yadad%2Fyadad-components/pipelines?per_page=3'`, then `.../pipelines/<id>/jobs`. Never retry, cancel or play a job.
- `pnpm` may not be on `PATH`; use `corepack pnpm`. Node >= 22.18. `@yadad/core`, `@yadad/theme` and `@yadad/testing` are dev dependencies linked from a sibling `../yadad` checkout (`link:`); install there first, then here. `pnpm test` and `pnpm build:css` also need the theme package built once in the engine checkout: `(cd ../yadad && pnpm install --frozen-lockfile && pnpm exec tsc -b packages/theme)`.
- `pnpm build` is `tsc -p tsconfig.build.json` plus `scripts/build-css.ts` (emits `dist/yadad-components.css`, exported as `./styles.css`).
- To release, add a changeset (`pnpm changeset`; patch for fixes, minor for features while pre-1.0), then run `pnpm changeset version` to bump the version and write `CHANGELOG.md`, and commit and push. The GitLab mirror's CI publishes any version the registry does not have yet (`scripts/release/publish.sh`) and skips publishing while changesets are pending.
- The `@yadad/core` peer range is `>=0.16.0 <1.0.0`. A new core minor needs no components release unless a feature needs it. When one does, add the engine minimum for that feature to the README Compatibility section and release.

- **The `@yadad` registry:** `@yadad/*` packages live on the LAN GitLab npm registry, which allows anonymous reads. Never open, search or name the npm config file in a command; the permission check blocks it, and you do not need it. Pass the registry as a flag instead: `npm view @yadad/core version --registry https://gitlab.base-camp.dev/api/v4/packages/npm/` to check a version, and `--@yadad:registry=https://gitlab.base-camp.dev/api/v4/packages/npm/` on `pnpm add` / `npm install` in a tree that has no registry config (a fresh worktree or scratch project).

## Styling guardrails

`THEMING.md` is generated by `scripts/theming.ts` from the CSS and TSX; never hand-edit it. Regenerate with `pnpm theming:docs`. `scripts/theming.test.ts` (`pnpm theming:check`, part of `pnpm test`) fails if it drifts, or on a hard-coded color, a stray length, or CSS outside the layer. A README change needs no changeset (docs only); `THEMING.md` ships in the package, so a change to it caused by a behavior change rides on that change's changeset.

Phone tap targets must be at least 44x44 CSS px. 44 px cannot be a literal (length guardrail), so each tap-target component declares a token-derived variable (two `space-4` plus `space-3`, i.e. `calc(var(--yadad-space-4) * 2 + var(--yadad-space-3))`): `--yadad-button-tap`, `--yadad-field-frame-checkbox-tap` (checkbox label only, via `:has()`), `--yadad-table-sort-tap`, `--yadad-tabs-tap`, `--yadad-select-tap`.

## Real-browser checks

`pnpm gallery` serves a page that renders every registry entry in all of its states, with light, dark (the engine's `darkTheme`), stress (the gallery's own deliberately different dark tokens), brand and 100%/200% text toggles. Use it for any UI change (desktop and 390x844 with touch, keyboard-only).

`gallery/check/` holds rerunnable, unpublished checks that drive Chromium via `playwright-core` and exit non-zero on failure:

```sh
pnpm check:gallery                 # starts the gallery, runs every check, one browser at a time
pnpm build && pnpm check:gallery --built   # what CI runs: against the built gallery and package
pnpm check:gallery --list           # the check names
pnpm check:gallery tabs-keyboard    # one check
```

CI runs them all in the Playwright image of the `playwright-core` version in `package.json`, so change the two together. A new check must fail, not pass, when the browser cannot start or what it looks for is not on the page.

If the machine's Chromium differs from the one `playwright-core` ships, set `PLAYWRIGHT_EXECUTABLE_PATH=/path/to/chrome-headless-shell`.

Each check's header comment says what it proves. `token-fallback.ts` needs `pnpm build` and no dev server. A native date control's intrinsic minimum width cannot be shrunk by CSS; where it is the only cause of page overflow, `phone-touch.ts` reports a documented limitation, not a failure.

## Keeping up with engine releases

`peerDependencies` declares which `@yadad/core` versions this set works with: `>=0.16.0 <1.0.0`, the whole 0.x line from the oldest version the set works with. A new core minor is already covered, so hosts never get a peer conflict and nothing needs widening. Compatibility is per feature: the README Compatibility section lists the engine minimum each newer feature needs, and an older engine simply does not show that feature. Check with:

```sh
corepack pnpm check:engine
```

It asks the registry for every published `@yadad/core` and `@yadad/testing` version, reports the newest, and exits non-zero if the declared range does not cover it (a core 1.0, say) or if the newest testing kit cannot run the kit against that core. It then proves the floor, the lowest version the range allows: the built and packed set is installed beside exactly that core and the renderer released for it, type-checked as a host would (`skipLibCheck: false`), imported, and drawn (`scripts/engine-floor/smoke.mjs`). CI's `test` job runs that part alone, `pnpm check:engine --floor`, and blocks the release; it takes seconds.

- A floor failure means the set started to need something newer (a value imported from `@yadad/core`, or a newer prop named in a declaration file). Stop needing it, or raise the floor. A component that reads a newer prop takes it apart in the body, not in the signature, so that the declarations do not name it.

- The engine registry is LAN-internal, so GitHub's public runners cannot reach it. From there the script skips loudly (`SKIP ... This is NOT a pass.`) and exits 0; the GitHub `engine-range` job is a documented no-op.
- The verdict comes from the `engine-range` job in `.gitlab-ci.yml`: `k8s` runner, default-branch pushes, `.post` stage after `release`, `allow_failure: true`, using only CI variables (`CI_API_V4_URL`, `CI_JOB_TOKEN`, `CI_SERVER_URL`) and `pnpm check:engine --install` (the floor, then the newest engine). A failing range or gate shows as a pipeline warning.
- `corepack pnpm check:engine --install` copies the repo to a temp dir, swaps the `link:` dev dependencies for the newest published `@yadad/core`/`@yadad/testing`, installs, and runs the full gate. A failure there is a component bug to fix or a contract change to report; do not narrow the range to hide it.
- Raise the floor (`>=0.16.0`) only when the set drops support for an old engine, and say so in a changeset. A core 1.0 needs the ceiling changed after that gate passes.

## Commit messages

[Angular format](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md), enforced by `.githooks/commit-msg` (enable with `git config core.hooksPath .githooks`). Same rules as the engine repo's `AGENTS.md`, except the scope is the component name (`text`, `data-table`), `registry`, `dev-infra` or `deps`. Commit early and often: one logical step per commit.

## Done when

- Contract kit passes for the entry.
- `registry/base.ts` references it.
- `UPSTREAM.md` row present (if anything was copied).
- Showcase renders the matching fixture without engine changes.

## How to add a component

1. Add `sets/base/<name>/v1/` with the component(s) and a `<name>.css`.
2. Register it in `registry/base.ts` (fields get `Input`/`Display`; layout and widgets as appropriate).
3. Add a `UPSTREAM.md` row if anything was copied or adapted.
4. Make the contract kit pass for the entry.
5. One component per commit, scope = the component name.
