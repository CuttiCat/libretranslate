import assert from "node:assert/strict"
import { test } from "node:test"
import { TranslateRequestSchema } from "#/schemas/requests/TranslateRequest.ts"

test("TranslateRequestSchema accepts one text or an array of texts", () => {
  for (const q of ["Hello", ["Hello", "Bye"]]) {
    assert.equal(
      TranslateRequestSchema.safeParse({ q, source: "auto", target: "de" }).success,
      true
    )
  }
})

test("TranslateRequestSchema rejects alternatives that are not non-negative integers", () => {
  for (const alternatives of [-1, 1.5]) {
    const request = { q: "Hello", source: "en", target: "de", alternatives }
    assert.equal(TranslateRequestSchema.safeParse(request).success, false)
  }
})
