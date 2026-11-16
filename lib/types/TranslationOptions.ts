import type { FullyUndefinable } from "@cutticat/types"
import type { TranslationFormat } from "./TranslationFormat.ts"

/** Translation request parameters. */
export type TranslationOptions = {
  /** Text to translate. */
  text: string
  /** Source language code (e.g. "en", "ru") or "auto" for auto-detection. */
  source: string
  /** Target language code (e.g. "en", "ru"). */
  target: string
} & FullyUndefinable<{
  /** Text format: "text" (default) or "html" for markup. */
  format: TranslationFormat
  /** Number of alternative translations. */
  alternatives: number
  /** Base URL of the LibreTranslate API instance. */
  baseUrl: string
  /** API key (required for libretranslate.com; optional for self-hosted). */
  apiKey: string
  /** fetch function for HTTP requests (defaults to globalThis.fetch; pass a mock for tests). */
  fetch: typeof globalThis.fetch
  /**
   * Cancels the request. Passed to `fetch`; once aborted, `translate` rejects with
   * `signal.reason`. For a timeout pass `AbortSignal.timeout(ms)`, combined with other signals
   * through `AbortSignal.any`.
   */
  signal: AbortSignal
}>
