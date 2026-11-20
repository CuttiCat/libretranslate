import type { z } from "zod"
import { LanguageDetectionSchema } from "../common/LanguageDetection.ts"

/** `/detect` response: candidate languages, most confident first. */
export const DetectResponseSchema = LanguageDetectionSchema.array()

/** Type inferred from {@link DetectResponseSchema}. */
export type DetectResponse = z.infer<typeof DetectResponseSchema>
