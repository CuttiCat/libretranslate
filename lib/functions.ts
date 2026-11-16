import type { DeepReadonly } from "@cutticat/types"
import type { TranslationOptions } from "./types/TranslationOptions.ts"
import { TranslateResponseSchema, type TranslateResponse } from "./schemas/TranslateResponse.ts"
import { defaultBaseUrl } from "./constants.ts"

/**
 * Translates text via the LibreTranslate API.
 *
 * @param options — translation parameters
 * @returns Promise with translation response
 * @throws {Error} On request failure (HTTP status included in message)
 * @throws {DOMException} When `signal` is aborted before or during the request: rejects with
 * `signal.reason`, which is an `AbortError` or `TimeoutError` unless the caller set its own reason
 *
 * @example
 * ```typescript
 * const result = await translate({
 *   text: "Hello, world!",
 *   source: "en",
 *   target: "ru"
 * })
 * console.log(result.translatedText) // "Привет, мир!"
 * ```
 *
 * @example
 * ```typescript
 * // With language auto-detection
 * const result = await translate({
 *   text: "Bonjour",
 *   source: "auto",
 *   target: "en"
 * })
 * console.log(result.translatedText) // "Hello"
 * console.log(result.detectedLanguage) // { code: "fr", confidence: 0.95 }
 * ```
 *
 * @example
 * ```typescript
 * // With custom API and key
 * const result = await translate({
 *   text: "Hello",
 *   source: "en",
 *   target: "es",
 *   baseUrl: "https://translate.example.com",
 *   apiKey: "your-api-key"
 * })
 * ```
 *
 * @example
 * ```typescript
 * // With custom fetch (e.g. for tests or proxy)
 * const result = await translate({
 *   text: "Hello",
 *   source: "en",
 *   target: "ru",
 *   fetch: myCustomFetch
 * })
 * ```
 *
 * @example
 * ```typescript
 * // Cancelled after 10 seconds
 * const result = await translate({
 *   text: "Hello",
 *   source: "en",
 *   target: "ru",
 *   signal: AbortSignal.timeout(10_000)
 * })
 * ```
 *
 * @example
 * ```typescript
 * // With alternative translations
 * const result = await translate({
 *   text: "Hello",
 *   source: "en",
 *   target: "ru",
 *   alternatives: 2
 * })
 * console.log(result.alternatives) // ["Здравствуй", "Приветствую"]
 * ```
 */
export async function translate({
  text,
  source,
  target,
  format = "text",
  alternatives = 0,
  apiKey,
  baseUrl = defaultBaseUrl,
  fetch = globalThis.fetch,
  signal,
}: DeepReadonly<TranslationOptions>): Promise<TranslateResponse> {
  // Validation

  if (alternatives < 0) throw new Error("Number of alternatives must be zero or positive")
  if (!Number.isInteger(alternatives)) throw new Error("Number of alternatives must be an integer")

  // Body creation

  const body: Record<string, unknown> = {
    q: text,
    source: source,
    target: target,
  }

  if (format != null) body.format = format
  if (alternatives > 0) body.alternatives = alternatives
  if (apiKey != null) body.api_key = apiKey

  // Request sending

  signal?.throwIfAborted()

  const url = new URL("/translate", baseUrl)
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? null,
  })

  // Response processing

  if (!response.ok)
    throw new Error(`Failed to translate text: ${response.status} ${response.statusText}`)

  const json = await response.json()
  const data = TranslateResponseSchema.parse(json)

  return data
}
