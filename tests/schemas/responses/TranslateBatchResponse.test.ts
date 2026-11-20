import assert from "node:assert/strict"
import { test } from "node:test"
import { TranslateBatchResponseSchema } from "#/schemas/responses/TranslateBatchResponse.ts"

test("TranslateBatchResponseSchema accepts arrays and rejects a single translatedText string", () => {
  assert.equal(TranslateBatchResponseSchema.safeParse({ translatedText: ["Hallo"] }).success, true)
  assert.equal(TranslateBatchResponseSchema.safeParse({ translatedText: "Hallo" }).success, false)
})
