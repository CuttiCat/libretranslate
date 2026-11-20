import { z } from "zod"

/** `/detect` request body. */
export const DetectRequestSchema = z.object({
  q: z.string(),
  api_key: z.string().optional(),
})

/** Type inferred from {@link DetectRequestSchema}. */
export type DetectRequest = z.infer<typeof DetectRequestSchema>
