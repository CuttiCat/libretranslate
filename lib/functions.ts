import type { DeepReadonly } from "@moontalk/types"
import type { TranslationOptions } from "./types/TranslationOptions.js"
import { TranslateResponseSchema, type TranslateResponse } from "./schemas/TranslateResponse.js"
import { defaultBaseUrl } from "./constants.js"

/**
 * Переводит текст через API LibreTranslate.
 *
 * @param options — параметры перевода
 * @returns Promise с ответом перевода
 * @throws {Error} При ошибке запроса (в сообщении указан HTTP-статус)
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
 * // С автоопределением языка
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
 * // С кастомным API и ключом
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
 * // С кастомным fetch (например, для тестов или прокси)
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
 * // С альтернативными переводами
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

  const url = new URL("/translate", baseUrl)
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

  // Response processing

  if (!response.ok)
    throw new Error(`Failed to translate text: ${response.status} ${response.statusText}`)

  const json = await response.json()
  const data = TranslateResponseSchema.parse(json)

  return data
}
