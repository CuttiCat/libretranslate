import { z } from "zod"

/**
 * One guess of the language a text is written in, as `/translate` and `/detect` return it.
 * `confidence` goes from `0` to `100`.
 */
export const LanguageDetectionSchema = z.object({
  language: z.string(),
  confidence: z.number(),
})

/** Type inferred from {@link LanguageDetectionSchema}. */
export type LanguageDetection = z.infer<typeof LanguageDetectionSchema>
