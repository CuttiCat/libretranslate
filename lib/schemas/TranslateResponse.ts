import { z } from "zod"
import { DetectedLanguageSchema } from "./DetectedLanguage.js"

/** Схема ответа перевода. */
export const TranslateResponseSchema = z.object({
  translatedText: z.string(),
  detectedLanguage: DetectedLanguageSchema.optional(),
  alternatives: z.array(z.string()).optional(),
})

/** Ответ перевода от API LibreTranslate. */
export type TranslateResponse = z.infer<typeof TranslateResponseSchema>
