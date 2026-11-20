import { z } from "zod"
import { LanguageDetectionSchema } from "../common/LanguageDetection.ts"

/**
 * `/translate` response for a single text. `alternatives` comes when they were requested,
 * `detectedLanguage` when `source` was `"auto"`.
 */
export const TranslateResponseSchema = z.object({
  translatedText: z.string(),
  alternatives: z.string().array().optional(),
  detectedLanguage: LanguageDetectionSchema.optional(),
})

/** Type inferred from {@link TranslateResponseSchema}. */
export type TranslateResponse = z.infer<typeof TranslateResponseSchema>
