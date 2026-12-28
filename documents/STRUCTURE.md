# @cutticat/libretranslate Structure

> File and directory organization for the CuttiCat LibreTranslate library

## Table of Contents

- [Overview](#overview)
- [Root Directory](#root-directory)
- [Configuration](#configuration)

## Overview

`@cutticat/libretranslate` is a standalone library for working with the LibreTranslate API (text
translation). Built as an ESM module via tsdown. Source in `lib/`, tests in `tests/`, artifacts in
`dist/`.

## Root Directory

- `libretranslate/`
  - `lib/` — Library source code
    - `index.ts` — public barrel
    - `LibreTranslateClient.ts` — the client class and the options of its methods
    - `types.ts` — `Translation`, the result type the client builds itself, and
      `LibreTranslateEndpoint`
    - `errors/` — `LibreTranslateError` with its factories
    - `schemas/` — public zod schemas of the wire format, one file per schema with the inferred
      type, and a barrel in each folder
      - `common/` — building blocks shared by bodies: `TranslationFormat`, `Language`,
        `LanguageDetection`
      - `requests/` — request bodies of `/translate` and `/detect`
      - `responses/` — response bodies of every endpoint, and the error body
  - `tests/` — Tests, mirroring `lib/`
    - `LibreTranslateClient.test.ts` — client against a mock `fetch` with bodies taken from the
      LibreTranslate server source
    - `errors/`, `schemas/` — error factories and schemas, in the folders of `lib/`
    - `types.test.ts` — type assertions and `@ts-expect-error` checks of the public types
  - `documents/` — Documentation (SCRIPTS.md, STYLE_GUIDE.md, STRUCTURE.md)
  - `dist/` — Build artifacts (generated)
  - `package.json`
  - `pnpm-workspace.yaml`
  - `tsconfig.json` — TypeScript configuration
  - `tsconfig.build.json` — Build configuration
  - `tsdown.config.ts` — tsdown configuration
  - `biome.json` — Biome linter and formatter
  - `.markdownlint.json`
  - `gitflic-ci.yaml`
  - `.editorconfig`
  - `.husky/` — git hooks (`pre-commit`, `pre-push`), installed by `pnpm install`
  - `.vscode/`
    - `settings.json` — shared editor settings
    - `extensions.json` — recommended VS Code extensions
  - `.gitignore`
  - `.gitattributes`
  - `LICENSE.txt`
  - `README.md`

## Configuration

- **package.json** `imports` — subpath import `#/*` → `./lib/*`; tests import the code under
  test through it
- **tsconfig.json** — TypeScript 7 for `lib/` and `tests/`; `.ts` import extensions and erasable
  syntax only, so Node.js runs the sources as is; `lib` matches the `engines.node` floor
- **tsconfig.build.json** — extends tsconfig, only `lib/` for build; `isolatedDeclarations` is
  off because of the exported zod schemas
- **tsdown.config.ts** — build from `lib/index.ts` to `dist/`, ESM + d.ts
- **biome.json** — lint, format and import order (Markdown formatter off); the rules it
  enforces are listed in [STYLE_GUIDE.md](STYLE_GUIDE.md#checked-by-tools)
- **pnpm-workspace.yaml** — pnpm dependency permissions; tsdown agent skills are denied;
  `@cutticat/*` skips the one-day `minimumReleaseAge` delay, since our own CI publishes it
- **.markdownlint.json** — Markdown line length **100** (MD013); see
  [STYLE_GUIDE.md](STYLE_GUIDE.md#markdown)
- **.vscode/settings.json** — shared VS Code settings
- **.vscode/extensions.json** — Biome, markdownlint and TypeScript 7 recommendations
