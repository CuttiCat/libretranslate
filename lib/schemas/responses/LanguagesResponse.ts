import type { z } from "zod"
import { LanguageSchema } from "../common/Language.ts"

/** `/languages` response: every language the server translates from. */
export const LanguagesResponseSchema = LanguageSchema.array()

/** Type inferred from {@link LanguagesResponseSchema}. */
export type LanguagesResponse = z.infer<typeof LanguagesResponseSchema>
