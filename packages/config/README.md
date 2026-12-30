# @profile-hub/config

The lint, formatting, and TypeScript baselines shared by every workspace.

The ruleset is ported from [mojica](https://github.com/kishimin/mojica). It lives here rather than
in each application because the public site and the administrator console would otherwise drift
apart the first time one of them was relaxed to get a change through.

## What this exports

| Subpath            | Contents                                                            |
| ------------------ | ------------------------------------------------------------------- |
| `./eslint/base`    | Rules every workspace shares regardless of framework                |
| `./eslint/react`   | `createReactConfig({ tsconfigRootDir })` for the React applications |
| `./oxlint`         | The oxlint rule set each application copies into `.oxlintrc.json`   |
| `./markuplint`     | The markuplint configuration for JSX markup checks                  |
| `./prettier`       | The Prettier options mirrored by the repository root                |
| `./tsconfig/base`  | Strict TypeScript defaults                                          |
| `./tsconfig/react` | `./tsconfig/base` plus DOM libraries and the JSX runtime            |

## Custom rules

`eslint/rules/` holds five rules with no upstream equivalent. `eslint/rules.test.mjs` covers each of
them, and CI runs it, because these rules exist in one place only — a regression here weakens every
application at once.

| Rule                                     | What it enforces                                            |
| ---------------------------------------- | ----------------------------------------------------------- |
| `prefer-object-derived-union`            | String unions derive from an `as const` object              |
| `prefer-generated-image-msw-handler`     | No hand-written `http.post("*/images")` MSW handler         |
| `prefer-named-exports-in-utils`          | No default exports under `utils/`                           |
| `limit-props-keys`                       | A `*Props` type carries at most five keys                   |
| `require-blank-line-between-form-fields` | Direct children of a `<form>` are separated by a blank line |

`prefer-generated-image-msw-handler` is inert until the API gains an image endpoint, which is v2
work. Turn on orval's mock output in the same change that adds the endpoint, so the generated
handler the rule points at exists.

## Repository limits

`eslint/repository.mjs` and `limits/` hold the limits of the root `CLAUDE.md`. They run from the
repository root with `bun run lint:repository`, because no workspace covers `acceptance/`, and
disable comments do not lift them. CI also counts the acceptance criteria of the issues that a pull
request closes.

## Screenshots of the stories

`bun run vrt:capture` in a frontend stores a picture of every story of `storybook-static` in
`__screenshots__`, with `playwright/capture.config.ts`. It fails when a story does not render, so
that an error page is never taken for the story.

`bun run vrt` compares these pictures with the baseline in `.reg-snapshots` and fails when one
changed; the report is `.reg/index.html`. A new, removed or renamed story is only listed, so its
picture becomes the baseline without a review. `bun run vrt:accept` takes the current pictures as
the baseline.

The nightly CI keeps its own baseline in the GitHub Actions cache. After a change it stays red, with
the report attached to the run. When the change is intended, accept it with
`gh workflow run ci-nightly.yml -f accept_pictures=true`. That run takes new pictures of both
frontends, so it also accepts what was merged after the report. GitHub deletes a cache that nobody
read for 7 days, or when the caches of the repository grow too large. The next run then starts a new
baseline without comparing.

## Markup rules

Each frontend copies `markuplint/markuplintrc.json` into `.markuplintrc.json`. It takes the
recommended React preset, with two changes:

- `security/no-event-handler-attr` is off. It is meant for handlers written in HTML; React attaches
  `onClick` from the script.
- Pictures need an `alt` attribute instead of an accessible name. markuplint 5.11.0 reports a
  picture that has one ([markuplint#5383](https://github.com/markuplint/markuplint/issues/5383)).
  Remove the exception once the fix is released.

## Architectural boundaries

`eslint-plugin-boundaries` enforces the unidirectional layering:

- `shared/` must not depend on `features/` or `app/`
- `features/<feature>` must not import another feature
- nothing may import `app/`

The shared layer covers
`src/{api,assets,components,hooks,images,lib,models,providers,schemas,styles,theme,types,utils,tests}`.
A directory outside that list is unclassified, and an unclassified directory is not checked at all —
so adding a new top-level directory under `src/` means adding it here too.

## Changing a rule

Change it here, never by relaxing an application's own configuration. Run the rule tests afterwards:

```bash
bun run test
```
