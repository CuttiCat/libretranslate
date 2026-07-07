import { z } from "zod"

/** Detected language info schema. */
export const DetectedLanguageSchema = z.object({
  code: z.string(),
  confidence: z.number(),
})

/** Detected language info (when using auto-detection). */
export type DetectedLanguage = z.infer<typeof DetectedLanguageSchema>
