import { z } from "zod"

/**
 * Language the server translates from, as one item of the `/languages` response: its code, its
 * English name, and the codes of the languages it translates into.
 */
export const LanguageSchema = z.object({
  code: z.string(),
  name: z.string(),
  targets: z.string().array(),
})

/** Type inferred from {@link LanguageSchema}. */
export type Language = z.infer<typeof LanguageSchema>
