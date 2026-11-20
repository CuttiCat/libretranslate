import { z } from "zod"
import { LanguageDetectionSchema } from "../common/LanguageDetection.ts"

/**
 * `/translate` response for an array of texts: each field is an array with one entry per text,
 * in the order of the request.
 */
export const TranslateBatchResponseSchema = z.object({
  translatedText: z.string().array(),
  alternatives: z.string().array().array().optional(),
  detectedLanguage: LanguageDetectionSchema.array().optional(),
})

/** Type inferred from {@link TranslateBatchResponseSchema}. */
export type TranslateBatchResponse = z.infer<typeof TranslateBatchResponseSchema>
