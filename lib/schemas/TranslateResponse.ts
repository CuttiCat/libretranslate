import { z } from "zod"
import { DetectedLanguageSchema } from "./DetectedLanguage.js"

/** Translation response schema. */
export const TranslateResponseSchema = z.object({
  translatedText: z.string(),
  detectedLanguage: DetectedLanguageSchema.optional(),
  alternatives: z.array(z.string()).optional(),
})

/** Translation response from the LibreTranslate API. */
export type TranslateResponse = z.infer<typeof TranslateResponseSchema>
