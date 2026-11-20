import assert from "node:assert/strict"
import { test } from "node:test"
import { LanguageDetectionSchema } from "#/schemas/common/LanguageDetection.ts"

test("LanguageDetectionSchema accepts the server shape and rejects code instead of language", () => {
  assert.equal(LanguageDetectionSchema.safeParse({ language: "fr", confidence: 90 }).success, true)
  assert.equal(LanguageDetectionSchema.safeParse({ code: "fr", confidence: 0.9 }).success, false)
})
