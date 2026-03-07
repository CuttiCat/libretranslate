import { z } from "zod"

/** Схема информации об определённом языке. */
export const DetectedLanguageSchema = z.object({
  code: z.string(),
  confidence: z.number(),
})

/** Информация об определённом языке (при автоопределении). */
export type DetectedLanguage = z.infer<typeof DetectedLanguageSchema>
