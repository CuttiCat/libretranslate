import { z } from "zod"
import { TranslationFormatSchema } from "../common/TranslationFormat.ts"

/**
 * `/translate` request body. `q` is one text or an array of texts; `source` is a language code
 * or `"auto"`. The server treats a missing `format` as `"text"` and a missing `alternatives` as
 * `0`.
 */
export const TranslateRequestSchema = z.object({
  q: z.union([z.string(), z.string().array()]),
  source: z.string(),
  target: z.string(),
  format: TranslationFormatSchema.optional(),
  alternatives: z.number().int().nonnegative().optional(),
  api_key: z.string().optional(),
})

/** Type inferred from {@link TranslateRequestSchema}. */
export type TranslateRequest = z.infer<typeof TranslateRequestSchema>
