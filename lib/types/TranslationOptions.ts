import type { FullyUndefinable } from "@moontalk/types"
import type { TranslationFormat } from "./TranslationFormat.js"

/** Параметры запроса перевода. */
export type TranslationOptions = {
  /** Текст для перевода. */
  text: string
  /** Код исходного языка (например, "en", "ru") или "auto" для автоопределения. */
  source: string
  /** Код целевого языка (например, "en", "ru"). */
  target: string
} & FullyUndefinable<{
  /** Формат текста: "text" (по умолчанию) или "html" для разметки. */
  format: TranslationFormat
  /** Количество альтернативных переводов. */
  alternatives: number
  /** Базовый URL экземпляра API LibreTranslate. */
  baseUrl: string
  /** API-ключ (обязателен для libretranslate.com; опционален для self-hosted). */
  apiKey: string
  /** Функция fetch для HTTP-запросов (по умолчанию globalThis.fetch; для тестов можно передать мок). */
  fetch: typeof globalThis.fetch
}>
