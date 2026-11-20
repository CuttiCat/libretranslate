import { z } from "zod"

/** Body the server sends with an error status. */
export const ErrorResponseSchema = z.object({
  error: z.string(),
})

/** Type inferred from {@link ErrorResponseSchema}. */
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>
