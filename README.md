# @cutticat/libretranslate

Library for working with the LibreTranslate API.

## Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API](#api)
- [Documentation](#documentation)
- [Requirements](#requirements)

## Overview

The library provides the `translate` function for translating text via the LibreTranslate API.
Supports language auto-detection, alternative translations, custom baseUrl and API key. Uses Zod for
response validation and types from `@cutticat/types`.

## Installation

```bash
pnpm i @cutticat/libretranslate
```

## Quick Start

```typescript
import { translate } from "@cutticat/libretranslate"

const result = await translate({
  text: "Hello, world!",
  source: "en",
  target: "ru",
})
console.log(result.translatedText) // "Привет, мир!"
```

With language auto-detection:

```typescript
const result = await translate({
  text: "Bonjour",
  source: "auto",
  target: "en",
})
console.log(result.translatedText) // "Hello"
console.log(result.detectedLanguage) // { code: "fr", confidence: 0.95 }
```

With cancellation: `signal` goes to `fetch`, and an aborted request rejects with `signal.reason`.
For a timeout pass `AbortSignal.timeout(ms)`; combine it with your own signal through
`AbortSignal.any`:

```typescript
const result = await translate({
  text: "Hello",
  source: "en",
  target: "ru",
  signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
})
```

## API

### Functions

- `translate(options)` — translates text via the LibreTranslate API; returns
  `Promise<TranslateResponse>`; throws `Error` on request failure and rejects with
  `signal.reason` when `signal` aborts

### Types

- `TranslationOptions` — translation parameters (`text`, `source`, `target`, `format?`,
  `alternatives?`, `baseUrl?`, `apiKey?`, `fetch?`, `signal?`)
- `TranslationFormat` — `"text"` | `"html"`
- `TranslateResponse` — response (`translatedText`, `detectedLanguage?`, `alternatives?`)
- `DetectedLanguage` — detected language info (`code`, `confidence`)

### Constants

- `defaultBaseUrl` — default URL (`https://libretranslate.com`)

## Documentation

Detailed documentation:

- [Project structure](documents/STRUCTURE.md)
- [Scripts](documents/SCRIPTS.md)
- [Style guide](documents/STYLE_GUIDE.md)
- [Contributing](documents/CONTRIBUTING.md)

Full API documentation is available in JSDoc comments. Use IDE autocomplete to browse it.

## Requirements

- Node.js >= 24.14.0
- pnpm >= 12.21.0
- TypeScript >= 5.9.0
