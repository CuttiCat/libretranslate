import type { LanguageDetection } from "./schemas/common/LanguageDetection.ts"

/** Endpoint the client calls, relative to the base URL. */
export type LibreTranslateEndpoint = "/translate" | "/detect" | "/languages"

/** Translation of one text. */
export type Translation = {
  /** Translated text. */
  text: string
  /**
   * Other translations, best first, without {@link Translation.text}. Empty unless
   * `alternatives` was requested; the server never returns them for HTML.
   */
  alternatives: string[]
  /**
   * Source language the server picked when `source` was `"auto"`; `undefined` when the
   * source language was given. In a batch the server detects one language for the whole batch.
   */
  detectedLanguage: LanguageDetection | undefined
}
