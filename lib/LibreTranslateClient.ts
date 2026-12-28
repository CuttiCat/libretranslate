import type { z } from "zod"
import type { FullyUndefinable } from "@cutticat/types"
import { LibreTranslateError } from "./errors/LibreTranslateError.ts"
import type { Language } from "./schemas/common/Language.ts"
import type { LanguageDetection } from "./schemas/common/LanguageDetection.ts"
import type { TranslationFormat } from "./schemas/common/TranslationFormat.ts"
import type { DetectRequest } from "./schemas/requests/DetectRequest.ts"
import {
  type TranslateRequest,
  TranslateRequestSchema,
} from "./schemas/requests/TranslateRequest.ts"
import { DetectResponseSchema } from "./schemas/responses/DetectResponse.ts"
import { ErrorResponseSchema } from "./schemas/responses/ErrorResponse.ts"
import { LanguagesResponseSchema } from "./schemas/responses/LanguagesResponse.ts"
import { TranslateBatchResponseSchema } from "./schemas/responses/TranslateBatchResponse.ts"
import { TranslateResponseSchema } from "./schemas/responses/TranslateResponse.ts"
import type { LibreTranslateEndpoint, Translation } from "./types.ts"

/** Options for the {@link LibreTranslateClient} constructor. */
export type LibreTranslateClientOptions = {
  /**
   * Root URL of the server, such as `https://libretranslate.com` or
   * `https://example.com/libretranslate/`. Endpoints resolve under its path, with or without a
   * trailing slash.
   */
  baseUrl: string | URL
} & FullyUndefinable<{
  /** API key, sent as `api_key`. Public instances require one; self-hosted ones may not. */
  apiKey: string
  /**
   * `fetch` used for every request. Defaults to `globalThis.fetch`, read on each request, so
   * mocks installed after the client is created still apply.
   */
  fetch: typeof globalThis.fetch
}>

/** Options for {@link LibreTranslateClient.translate} and {@link LibreTranslateClient.translateBatch}. */
export type TranslateOptions = {
  /** Code of the language to translate into, such as `"ru"`. */
  target: string
} & FullyUndefinable<{
  /** Code of the source language, or `"auto"` to let the server detect it. Defaults to `"auto"`. */
  source: string
  /** Format of the input. Defaults to `"text"`. */
  format: TranslationFormat
  /**
   * How many alternative translations to return per text, a non-negative integer; the server
   * may return fewer. Defaults to `0`. A server may cap it (`--alternatives-limit`, off by default) and answer with HTTP 400
   * above the cap.
   */
  alternatives: number
  /** Cancels the request; the call then rejects with `signal.reason`. */
  signal: AbortSignal
}>

/** Options for {@link LibreTranslateClient.detectLanguage}. */
export type DetectLanguageOptions = FullyUndefinable<{
  /** Cancels the request; the call then rejects with `signal.reason`. */
  signal: AbortSignal
}>

/** Options for {@link LibreTranslateClient.getLanguages}. */
export type GetLanguagesOptions = FullyUndefinable<{
  /** Cancels the request; the call then rejects with `signal.reason`. */
  signal: AbortSignal
}>

/**
 * Client for one LibreTranslate server.
 *
 * Every method rejects with {@link LibreTranslateError} when the server answers with an error
 * status or an unexpected body, with `signal.reason` when the signal aborts, and with the error
 * of `fetch` itself on network failures.
 *
 * @example
 * ```typescript
 * const client = new LibreTranslateClient({
 *   baseUrl: "https://libretranslate.com",
 *   apiKey: process.env.LIBRETRANSLATE_API_KEY,
 * })
 *
 * const { text } = await client.translate("Hello, world!", { source: "en", target: "ru" })
 * ```
 */
export class LibreTranslateClient {
  // Fields

  readonly #baseUrl: URL
  readonly #apiKey: string | undefined
  readonly #fetch: typeof globalThis.fetch | undefined

  // Constructor

  /**
   * @param options - Server URL, API key and `fetch`.
   * @throws {TypeError} When `baseUrl` is not an absolute URL.
   */
  constructor({ baseUrl, apiKey, fetch }: Readonly<LibreTranslateClientOptions>) {
    // A fresh URL even for a URL argument: the trailing slash below must not mutate the caller's
    const url = URL.parse(String(baseUrl))
    if (url == null) throw new TypeError(`baseUrl must be an absolute URL, got ${String(baseUrl)}`)
    if (!url.pathname.endsWith("/")) url.pathname += "/"

    this.#baseUrl = url
    this.#apiKey = apiKey
    this.#fetch = fetch
  }

  // Methods

  // - Public

  /**
   * Translates one text.
   *
   * @param text - Text to translate. The server rejects an empty string and a text over its
   * character limit with HTTP 400.
   * @param options - Target and source languages, format, alternatives and signal.
   * @returns The translation.
   * @throws {RangeError} When `alternatives` is not a non-negative integer.
   * @throws {LibreTranslateError} When the server rejects the request or answers with an
   * unexpected body.
   *
   * @example
   * ```typescript
   * const { text, detectedLanguage } = await client.translate("Привет, мир!", { target: "en" })
   * // text: "Hello, world!", detectedLanguage: { language: "ru", confidence: 90 }
   * ```
   */
  async translate(text: string, options: Readonly<TranslateOptions>): Promise<Translation> {
    const request = this.#translateRequest(text, options)
    const response = await this.#send(
      "/translate",
      TranslateResponseSchema,
      request,
      options.signal
    )

    return {
      text: response.translatedText,
      alternatives: response.alternatives ?? [],
      detectedLanguage: response.detectedLanguage,
    }
  }

  /**
   * Translates several texts in one request.
   *
   * With `source: "auto"` the server detects one language for the whole batch, so every item
   * carries the same `detectedLanguage`. A server may cap the batch size (`--batch-limit`, off by
   * default) and answer with HTTP 400 above the cap.
   *
   * @param texts - Texts to translate. An empty array resolves to `[]` without a request.
   * @param options - Target and source languages, format, alternatives and signal.
   * @returns Translations in the order of `texts`.
   * @throws {RangeError} When `alternatives` is not a non-negative integer.
   * @throws {LibreTranslateError} When the server rejects the request or answers with an
   * unexpected body.
   *
   * @example
   * ```typescript
   * const translations = await client.translateBatch(["Hello", "Goodbye"], { target: "ru" })
   * translations.map(translation => translation.text) // ["Привет", "До свидания"]
   * ```
   */
  async translateBatch(
    texts: readonly string[],
    options: Readonly<TranslateOptions>
  ): Promise<Translation[]> {
    // Request

    const request = this.#translateRequest([...texts], options)

    if (texts.length === 0) {
      options.signal?.throwIfAborted()
      return []
    }

    const response = await this.#send(
      "/translate",
      TranslateBatchResponseSchema,
      request,
      options.signal
    )

    // Response

    const { translatedText, alternatives, detectedLanguage } = response

    if (translatedText.length !== texts.length) {
      throw LibreTranslateError.unexpectedBody({
        endpoint: "/translate",
        cause: new RangeError(
          `translatedText must have ${texts.length} items, got ${translatedText.length}`
        ),
      })
    }

    return translatedText.map((text, index) => ({
      text,
      alternatives: alternatives?.[index] ?? [],
      detectedLanguage: detectedLanguage?.[index],
    }))
  }

  /**
   * Detects the language of a text.
   *
   * @param text - Text to inspect. The server rejects an empty string with HTTP 400.
   * @param options - Signal.
   * @returns Candidate languages, most confident first. When nothing is detected the server
   * returns a single `{ language: "en", confidence: 0 }`.
   * @throws {LibreTranslateError} When the server rejects the request or answers with an
   * unexpected body.
   *
   * @example
   * ```typescript
   * const [best] = await client.detectLanguage("Доброе утро, как дела?")
   * // best: { language: "ru", confidence: 43 }
   * ```
   */
  async detectLanguage(
    text: string,
    { signal }: Readonly<DetectLanguageOptions> = {}
  ): Promise<LanguageDetection[]> {
    const request: DetectRequest = { q: text, api_key: this.#apiKey }
    return await this.#send("/detect", DetectResponseSchema, request, signal)
  }

  /**
   * Lists the languages the server translates from, each with the languages it translates into.
   *
   * @param options - Signal.
   * @returns Supported source languages.
   * @throws {LibreTranslateError} When the server rejects the request or answers with an
   * unexpected body.
   *
   * @example
   * ```typescript
   * const languages = await client.getLanguages()
   * const canTranslate = languages.some(({ code, targets }) => code === "en" && targets.includes("ru"))
   * ```
   */
  async getLanguages({ signal }: Readonly<GetLanguagesOptions> = {}): Promise<Language[]> {
    return await this.#send("/languages", LanguagesResponseSchema, undefined, signal)
  }

  // - Private

  /**
   * Builds the `/translate` body shared by single and batch requests.
   *
   * @param q - Text or texts to translate.
   * @param options - Translation options; `signal` is ignored.
   * @returns The request body, with the API key when the client has one.
   * @throws {RangeError} When `alternatives` is not a non-negative integer.
   */
  #translateRequest(
    q: TranslateRequest["q"],
    { target, source = "auto", format = "text", alternatives = 0 }: Readonly<TranslateOptions>
  ): TranslateRequest {
    // The server would silently truncate 1.5 to 1 and clamp -1 to 0
    const check = TranslateRequestSchema.shape.alternatives.safeParse(alternatives)

    if (!check.success) {
      throw new RangeError(`alternatives must be a non-negative integer, got ${alternatives}`, {
        cause: check.error,
      })
    }

    return {
      q,
      source,
      target,
      format,
      alternatives: alternatives > 0 ? alternatives : undefined,
      api_key: this.#apiKey,
    }
  }

  /**
   * Sends a request and reads the response.
   *
   * A request with a body goes as a JSON `POST`; without one, as a `GET`. Fields set to
   * `undefined` are left out of the JSON.
   *
   * @param endpoint - Endpoint to call.
   * @param schema - Schema of a successful response body.
   * @param body - Request body, or `undefined` for a `GET`.
   * @param signal - Cancels the request and the reading of the response.
   * @returns The response body parsed by `schema`.
   * @throws {LibreTranslateError} When the status is not `2xx`, or the body is not JSON or does
   * not match `schema`.
   */
  async #send<Schema extends z.ZodType>(
    endpoint: LibreTranslateEndpoint,
    schema: Schema,
    body: TranslateRequest | DetectRequest | undefined,
    signal: AbortSignal | undefined
  ): Promise<z.output<Schema>> {
    // Request

    signal?.throwIfAborted()

    // A bare call: browser fetch throws "Illegal invocation" when `this` is not the global object
    const fetch = this.#fetch ?? globalThis.fetch
    const url = new URL(`.${endpoint}`, this.#baseUrl)
    const response = await fetch(
      url,
      body == null
        ? { signal: signal ?? null }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: signal ?? null,
          }
    )

    // Body: `text()` follows the signal in real runtimes; the check covers mocks that do not

    const text = await response.text()
    signal?.throwIfAborted()

    let json: unknown

    try {
      json = JSON.parse(text)
    } catch (error) {
      if (response.ok) {
        throw LibreTranslateError.unexpectedBody({
          endpoint,
          status: response.status,
          cause: error,
        })
      }
    }

    // Error status

    if (!response.ok) {
      throw LibreTranslateError.fromResponse({
        endpoint,
        status: response.status,
        serverMessage: ErrorResponseSchema.safeParse(json).data?.error,
      })
    }

    // Validation

    const result = schema.safeParse(json)

    if (!result.success) {
      throw LibreTranslateError.unexpectedBody({
        endpoint,
        status: response.status,
        cause: result.error,
      })
    }

    return result.data
  }
}
