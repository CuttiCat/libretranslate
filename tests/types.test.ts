import assert from "node:assert/strict"
import { test } from "node:test"
import type { AssertEqual } from "@cutticat/types"
import { LibreTranslateError } from "#/errors/LibreTranslateError.ts"
import { LibreTranslateClient } from "#/LibreTranslateClient.ts"
import type { LanguageDetection } from "#/schemas/common/LanguageDetection.ts"
import type { TranslateRequest } from "#/schemas/requests/TranslateRequest.ts"
import type { LibreTranslateEndpoint, Translation } from "#/types.ts"

export type PublicTypesCases = [
  AssertEqual<
    Translation,
    { text: string; alternatives: string[]; detectedLanguage: LanguageDetection | undefined }
  >,
  AssertEqual<LanguageDetection, { language: string; confidence: number }>,
  AssertEqual<TranslateRequest["q"], string | string[]>,
  AssertEqual<LibreTranslateError["endpoint"], LibreTranslateEndpoint | undefined>,
  AssertEqual<Awaited<ReturnType<LibreTranslateClient["translateBatch"]>>, Translation[]>,
]

test("options reject what the server does not accept", async () => {
  const client = new LibreTranslateClient({
    baseUrl: "http://localhost",
    fetch: async () => Response.json({ translatedText: "" }),
  })

  // @ts-expect-error: target is required
  await client.translate("Hello", {})
  // @ts-expect-error: format is "text" or "html"
  await client.translate("Hello", { target: "ru", format: "xml" })
  // @ts-expect-error: only the endpoints the client calls
  LibreTranslateError.unexpectedBody({ endpoint: "/translate_file" })
  // @ts-expect-error: fromResponse needs a status
  LibreTranslateError.fromResponse({ endpoint: "/translate" })

  assert.ok(true)
})
