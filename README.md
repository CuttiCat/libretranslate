# @cutticat/libretranslate

Typed client for the [LibreTranslate](https://libretranslate.com) API: translation of one text or
a batch, language detection, and the list of supported language pairs.

A bare `fetch` to LibreTranslate leaves a few traps. A rejected request resolves normally, with
`{ "error": "es is not supported" }` in the body and the status on the side. A batch answers with
parallel arrays that have to be zipped back by index. The detected language comes as
`{ "language": "ru", "confidence": 90 }`, where confidence is a percentage. This package turns
error statuses into `LibreTranslateError` with the server message, zips batches into one object
per text, and checks every response body against the shape the server documents.

## Contents

- [Install](#install)
- [Usage](#usage)
- [Errors](#errors)
- [Cancellation](#cancellation)
- [API](#api)
- [Migrating from 1.x](#migrating-from-1x)
- [Documentation](#documentation)
- [Requirements](#requirements)

## Install

```bash
pnpm add @cutticat/libretranslate
```

## Usage

| Task | Call |
| --- | --- |
| Translate one text | `client.translate(text, { target })` |
| Translate several texts in one request | `client.translateBatch(texts, { target })` |
| Detect the language of a text | `client.detectLanguage(text)` |
| Check which pairs the server supports | `client.getLanguages()` |

```typescript
import { LibreTranslateClient } from "@cutticat/libretranslate"

const client = new LibreTranslateClient({
  baseUrl: "https://libretranslate.com",
  apiKey: process.env.LIBRETRANSLATE_API_KEY,
})

const { text } = await client.translate("Hello, world!", { source: "en", target: "ru" })
// "Привет, мир!"
```

`baseUrl` has no default: the public instance at libretranslate.com needs an API key, and most
setups run their own server. A path in `baseUrl` is kept, so
`https://example.com/libretranslate` sends requests to `https://example.com/libretranslate/translate`.

`source` defaults to `"auto"`. The server then detects the language and reports it:

```typescript
const { text, detectedLanguage } = await client.translate("Привет, мир!", { target: "en" })
// text: "Hello, world!"
// detectedLanguage: { language: "ru", confidence: 90 }
```

`detectedLanguage` is `undefined` when `source` was given. `confidence` goes from 0 to 100.

A batch is one request, and the result keeps the order of the input:

```typescript
const translations = await client.translateBatch(["Hello", "Goodbye"], { target: "ru" })
translations.map(translation => translation.text) // ["Привет", "До свидания"]
```

With `source: "auto"` the server detects one language for the whole batch, so every item gets the
same `detectedLanguage`. Texts in different languages need separate calls. An empty array resolves
to `[]` without a request.

`format: "html"` translates the text inside markup and keeps the tags. `alternatives: n` asks for
up to `n` more translations per text. The server may return fewer, or none, and never returns them
for HTML:

```typescript
const { text, alternatives } = await client.translate("Goodbye", { target: "ru", alternatives: 2 })
// text: "До свидания"
// alternatives: ["Прощай"]
```

Language codes go to the server as given. `getLanguages()` lists what a particular server accepts:

```typescript
const languages = await client.getLanguages()
const supported = languages.some(({ code, targets }) => code === "en" && targets.includes("ru"))
```

`detectLanguage` returns candidates, most confident first. When nothing is detected the server
answers with a single `{ language: "en", confidence: 0 }`:

```typescript
const [best] = await client.detectLanguage("Доброе утро, как дела?")
// { language: "ru", confidence: 43 }
```

The package covers `/translate`, `/detect` and `/languages`. File translation (`/translate_file`),
suggestions (`/suggest`) and the frontend settings (`/frontend/settings`) are not wrapped.

## Errors

| Thrown | When |
| --- | --- |
| `TypeError` | `baseUrl` is not an absolute URL (constructor) |
| `RangeError` | `alternatives` is not a non-negative integer; nothing is sent |
| `LibreTranslateError` | the server answers with an error status or a body of the wrong shape |
| `signal.reason` | the signal aborts, see [Cancellation](#cancellation) |
| the error of `fetch` | network failure, such as `TypeError: fetch failed` |

`LibreTranslateError` carries `endpoint`, `status` and `serverMessage`, the text of the `error`
field the server sent:

```typescript
import { LibreTranslateError } from "@cutticat/libretranslate"

try {
  await client.translate(text, { target: "xx" })
} catch (error) {
  if (!(error instanceof LibreTranslateError) || error.status !== 429) throw error
  // rate limited: retry later
}
```

Statuses the server uses:

- `400` — missing or unsupported language, unsupported pair, missing API key on a server that
  requires one, and a text, batch or `alternatives` over a limit the server sets (limits are off
  by default)
- `403` — invalid API key, or a client banned for repeated limit violations
- `429` — rate limit
- `500` — translation failed on the server

A `2xx` status on `LibreTranslateError` means the body was not JSON or did not match the
documented shape; `cause` holds the parse or validation error.

## Cancellation

Every method takes `signal`. Once it aborts, the call rejects with `signal.reason`; a signal that
is already aborted rejects before any request. For a timeout pass `AbortSignal.timeout(ms)`, and
combine it with your own signal through `AbortSignal.any`:

```typescript
const translation = await client.translate("Hello", {
  target: "ru",
  signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
})
```

## API

- `LibreTranslateClient` — client for one server
  - `new LibreTranslateClient({ baseUrl, apiKey?, fetch? })`
  - `translate(text, options)` → `Promise<Translation>`
  - `translateBatch(texts, options)` → `Promise<Translation[]>`
  - `detectLanguage(text, { signal? })` → `Promise<LanguageDetection[]>`
  - `getLanguages({ signal? })` → `Promise<Language[]>`
- `TranslateOptions` — `target`, `source?`, `format?`, `alternatives?`, `signal?`
- `Translation` — `text`, `alternatives`, `detectedLanguage`
- `LanguageDetection` — `language`, `confidence`
- `Language` — `code`, `name`, `targets`
- `TranslationFormat` — `"text"` | `"html"`
- `LibreTranslateError` — `endpoint`, `status`, `serverMessage`, `cause`; factories `default`,
  `fromResponse`, `unexpectedBody`
- Wire schemas with inferred types, useful for a proxy or a mock server that has to speak the same
  format:
  - requests: `TranslateRequestSchema`, `DetectRequestSchema`
  - responses: `TranslateResponseSchema`, `TranslateBatchResponseSchema`, `DetectResponseSchema`,
    `LanguagesResponseSchema`, `ErrorResponseSchema`
  - common: `LanguageDetectionSchema`, `LanguageSchema`, `TranslationFormatSchema`

JSDoc on every export has the full contract.

## Migrating from 1.x

2.0 replaces the `translate` function with a client and fixes responses with `source: "auto"`,
which 1.x rejected because it expected `detectedLanguage.code`.

| 1.x | 2.0 |
| --- | --- |
| `translate({ text, source, target, baseUrl, apiKey, fetch })` | `new LibreTranslateClient({ baseUrl, apiKey, fetch }).translate(text, { source, target })` |
| `baseUrl` defaults to `defaultBaseUrl` | `baseUrl` is required; `defaultBaseUrl` is gone |
| `source` is required | `source` defaults to `"auto"` |
| result `translatedText` | result `text` |
| result `alternatives` may be missing | result `alternatives` is always an array |
| `detectedLanguage.code` | `detectedLanguage.language`, `confidence` from 0 to 100 |
| `Error` with the status in the message | `LibreTranslateError` with `status` and `serverMessage` |
| `Error` for bad `alternatives` | `RangeError` |
| `TranslationOptions`, `DetectedLanguage`, `DetectedLanguageSchema` | `TranslateOptions`, `LanguageDetection`, `LanguageDetectionSchema` |
| `TranslateResponse` returned by `translate` | `Translation`; `TranslateResponse` is the wire type now |
| a path in `baseUrl` is dropped | a path in `baseUrl` is kept |
| one text per request | `translateBatch` sends many in one request |

## Documentation

- [Project structure](documents/STRUCTURE.md)
- [Scripts](documents/SCRIPTS.md)
- [Style guide](documents/STYLE_GUIDE.md)
- [Contributing](documents/CONTRIBUTING.md)

## Requirements

- Node.js >= 24.14.0
- ESM only
