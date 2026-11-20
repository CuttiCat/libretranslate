import { z } from "zod"

/** Text format: `"text"` for plain text, `"html"` to keep markup and translate only its text. */
export const TranslationFormatSchema = z.enum(["text", "html"])

/** Type inferred from {@link TranslationFormatSchema}. */
export type TranslationFormat = z.infer<typeof TranslationFormatSchema>
