import assert from "node:assert/strict"
import { test } from "node:test"
import { LibreTranslateError } from "#/errors/LibreTranslateError.ts"
import { DetectRequestSchema } from "#/schemas/requests/DetectRequest.ts"
import { TranslateRequestSchema } from "#/schemas/requests/TranslateRequest.ts"
import { LibreTranslateClient } from "#/LibreTranslateClient.ts"

// Response bodies below follow libretranslate/app.py of LibreTranslate 1.x. A 500 carries the
// generic description of Flask, since the handler re-raises before its own abort(500)

test("LibreTranslateClient.translate sends the documented body and reads the translation", async () => {
  const server = mockServer({ translatedText: "Привет" })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    apiKey: "key",
    fetch: server.fetch,
  })

  const translation = await client.translate("Hello", { source: "en", target: "ru" })

  assert.deepEqual(translation, { text: "Привет", alternatives: [], detectedLanguage: undefined })
  assert.equal(server.requests[0]?.url, "https://lt.example.com/translate")
  assert.equal(server.requests[0]?.method, "POST")
  assert.deepEqual(server.requests[0]?.body, {
    q: "Hello",
    source: "en",
    target: "ru",
    format: "text",
    api_key: "key",
  })
})

test("LibreTranslateClient.translate defaults source to auto and returns the detected language", async () => {
  const server = mockServer({
    translatedText: "Hello",
    detectedLanguage: { confidence: 90, language: "fr" },
  })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  const translation = await client.translate("Bonjour", { target: "en" })

  assert.deepEqual(translation.detectedLanguage, { language: "fr", confidence: 90 })
  assert.equal(server.requests[0]?.body?.source, "auto")
  assert.equal("api_key" in (server.requests[0]?.body ?? {}), false)
})

test("LibreTranslateClient.translate sends format and alternatives and returns the alternatives", async () => {
  const server = mockServer({ translatedText: "Привет", alternatives: ["Здравствуйте"] })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  const translation = await client.translate("<b>Hello</b>", {
    target: "ru",
    format: "html",
    alternatives: 1,
  })

  assert.deepEqual(translation.alternatives, ["Здравствуйте"])
  assert.equal(server.requests[0]?.body?.format, "html")
  assert.equal(server.requests[0]?.body?.alternatives, 1)
})

test("LibreTranslateClient sends bodies that match the request schemas", async () => {
  const translateServer = mockServer({ translatedText: ["Hallo"] })
  const detectServer = mockServer([{ confidence: 90, language: "en" }])
  const options = { baseUrl: "https://lt.example.com", apiKey: "key" }

  await new LibreTranslateClient({ ...options, fetch: translateServer.fetch }).translateBatch(
    ["Hello"],
    { target: "de", format: "html", alternatives: 2 }
  )
  await new LibreTranslateClient({ ...options, fetch: detectServer.fetch }).detectLanguage("Hello")

  const translateBody = translateServer.requests[0]?.body
  const detectBody = detectServer.requests[0]?.body
  assert.equal(TranslateRequestSchema.safeParse(translateBody).success, true)
  assert.equal(DetectRequestSchema.safeParse(detectBody).success, true)
})

test("LibreTranslateClient.translate rejects alternatives that are not non-negative integers", async () => {
  const server = mockServer({ translatedText: "" })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  for (const alternatives of [-1, 1.5, Number.NaN]) {
    await assert.rejects(client.translate("Hello", { target: "ru", alternatives }), RangeError)
  }

  assert.equal(server.requests.length, 0)
})

test("LibreTranslateClient resolves endpoints under the path of baseUrl", async () => {
  for (const baseUrl of [
    "https://example.com/lt",
    "https://example.com/lt/",
    new URL("https://example.com/lt"),
  ]) {
    const server = mockServer({ translatedText: "" })
    const client = new LibreTranslateClient({ baseUrl, fetch: server.fetch })

    await client.translate("Hello", { target: "ru" })

    assert.equal(server.requests[0]?.url, "https://example.com/lt/translate")
  }
})

test("LibreTranslateClient constructor throws TypeError on a relative baseUrl", () => {
  assert.throws(() => new LibreTranslateClient({ baseUrl: "/translate" }), {
    name: "TypeError",
    message: "baseUrl must be an absolute URL, got /translate",
  })
})

test("LibreTranslateClient.translateBatch sends an array and maps every item", async () => {
  const server = mockServer({
    translatedText: ["Hallo", "Tschüss"],
    alternatives: [["Servus"], []],
    detectedLanguage: [
      { confidence: 80, language: "en" },
      { confidence: 80, language: "en" },
    ],
  })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  const translations = await client.translateBatch(["Hello", "Bye"], {
    target: "de",
    alternatives: 1,
  })

  assert.deepEqual(server.requests[0]?.body?.q, ["Hello", "Bye"])
  assert.deepEqual(translations, [
    {
      text: "Hallo",
      alternatives: ["Servus"],
      detectedLanguage: { language: "en", confidence: 80 },
    },
    { text: "Tschüss", alternatives: [], detectedLanguage: { language: "en", confidence: 80 } },
  ])
})

test("LibreTranslateClient.translateBatch fills alternatives and detectedLanguage when the server omits them", async () => {
  const server = mockServer({ translatedText: ["Hallo", "Tschüss"] })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  const translations = await client.translateBatch(["Hello", "Bye"], { source: "en", target: "de" })

  assert.deepEqual(translations, [
    { text: "Hallo", alternatives: [], detectedLanguage: undefined },
    { text: "Tschüss", alternatives: [], detectedLanguage: undefined },
  ])
})

test("LibreTranslateClient calls fetch without binding it to the client", async () => {
  let receiver: unknown = "not called"
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: function (this: unknown) {
      receiver = this
      return Promise.resolve(Response.json([]))
    },
  })

  await client.getLanguages()

  assert.equal(receiver, undefined)
})

test("LibreTranslateClient.translateBatch resolves an empty array without a request", async () => {
  const server = mockServer({ translatedText: [] })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  assert.deepEqual(await client.translateBatch([], { target: "de" }), [])
  assert.equal(server.requests.length, 0)
})

test("LibreTranslateClient.translateBatch throws when the server returns another number of texts", async () => {
  const server = mockServer({ translatedText: ["Hallo"] })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  await assert.rejects(client.translateBatch(["Hello", "Bye"], { target: "de" }), {
    name: "LibreTranslateError",
    message: "LibreTranslate /translate returned an unexpected body",
    cause: new RangeError("translatedText must have 2 items, got 1"),
  })
})

test("LibreTranslateClient.detectLanguage returns the candidates", async () => {
  const server = mockServer([
    { confidence: 92, language: "fr" },
    { confidence: 8, language: "it" },
  ])
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  const candidates = await client.detectLanguage("Bonjour tout le monde")

  assert.deepEqual(candidates, [
    { language: "fr", confidence: 92 },
    { language: "it", confidence: 8 },
  ])
  assert.equal(server.requests[0]?.url, "https://lt.example.com/detect")
  assert.deepEqual(server.requests[0]?.body, { q: "Bonjour tout le monde" })
})

test("LibreTranslateClient.getLanguages sends a GET and returns the languages", async () => {
  const server = mockServer([{ code: "en", name: "English", targets: ["de", "ru"] }])
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    apiKey: "key",
    fetch: server.fetch,
  })

  const languages = await client.getLanguages()

  assert.deepEqual(languages, [{ code: "en", name: "English", targets: ["de", "ru"] }])
  assert.equal(server.requests[0]?.url, "https://lt.example.com/languages")
  assert.equal(server.requests[0]?.method, "GET")
})

test("LibreTranslateClient throws LibreTranslateError with the status and the server message", async () => {
  const cases = [
    { status: 400, statusText: "Bad Request", error: "xx is not supported" },
    { status: 403, statusText: "Forbidden", error: "Invalid API key" },
    { status: 429, statusText: "Too Many Requests", error: "Slowdown: 20 per 1 minute" },
    {
      status: 500,
      statusText: "Internal Server Error",
      error: "The server encountered an internal error and was unable to complete your request.",
    },
  ]

  for (const { status, statusText, error } of cases) {
    const server = mockServer({ error }, { status, statusText })
    const client = new LibreTranslateClient({
      baseUrl: "https://lt.example.com",
      fetch: server.fetch,
    })

    await assert.rejects(client.translate("Hello", { target: "xx" }), (thrown: unknown) => {
      assert.ok(thrown instanceof LibreTranslateError)
      assert.equal(thrown.name, "LibreTranslateError")
      assert.equal(thrown.status, status)
      assert.equal(thrown.endpoint, "/translate")
      assert.equal(thrown.serverMessage, error)
      assert.equal(thrown.message, `LibreTranslate /translate failed with HTTP ${status}: ${error}`)
      return true
    })
  }
})

test("LibreTranslateClient leaves serverMessage undefined when the error body is not JSON", async () => {
  const server = mockServer("<html>Bad Gateway</html>", { status: 502, statusText: "Bad Gateway" })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  await assert.rejects(client.getLanguages(), {
    name: "LibreTranslateError",
    status: 502,
    message: "LibreTranslate /languages failed with HTTP 502",
    serverMessage: undefined,
  })
})

test("LibreTranslateClient throws LibreTranslateError on a body that does not match the schema", async () => {
  const server = mockServer({
    translatedText: "Hello",
    detectedLanguage: { code: "fr", confidence: 0.9 },
  })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  await assert.rejects(client.translate("Bonjour", { target: "en" }), (thrown: unknown) => {
    assert.ok(thrown instanceof LibreTranslateError)
    assert.equal(thrown.status, 200)
    assert.equal(thrown.message, "LibreTranslate /translate returned an unexpected body")
    assert.ok(thrown.cause != null)
    return true
  })
})

test("LibreTranslateClient throws LibreTranslateError on a success body that is not JSON", async () => {
  const server = mockServer("not json")
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })

  await assert.rejects(client.detectLanguage("Hello"), {
    name: "LibreTranslateError",
    status: 200,
    message: "LibreTranslate /detect returned an unexpected body",
  })
})

test("LibreTranslateClient rejects with the signal reason without a request when already aborted", async () => {
  const server = mockServer({ translatedText: ["Hallo"] })
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: server.fetch,
  })
  const reason = new Error("cancelled by caller")
  const signal = AbortSignal.abort(reason)

  await assert.rejects(
    client.translate("Hello", { target: "de", signal }),
    error => error === reason
  )
  await assert.rejects(
    client.translateBatch([], { target: "de", signal }),
    error => error === reason
  )
  await assert.rejects(client.detectLanguage("Hello", { signal }), error => error === reason)
  await assert.rejects(client.getLanguages({ signal }), error => error === reason)
  assert.equal(server.requests.length, 0)
})

test("LibreTranslateClient rejects with the signal reason when aborted mid-request", async () => {
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: hangingFetch,
  })
  const controller = new AbortController()
  const reason = new Error("cancelled by caller")
  const promise = client.translate("Hello", { target: "de", signal: controller.signal })

  controller.abort(reason)

  await assert.rejects(promise, error => error === reason)
})

test("LibreTranslateClient rejects with TimeoutError when AbortSignal.timeout fires", async () => {
  const client = new LibreTranslateClient({
    baseUrl: "https://lt.example.com",
    fetch: hangingFetch,
  })

  await assert.rejects(client.getLanguages({ signal: AbortSignal.timeout(10) }), {
    name: "TimeoutError",
  })
})

// Helpers

/** Request seen by {@link mockServer}. */
type RecordedRequest = {
  url: string
  method: string
  body: Record<string, unknown> | undefined
}

/**
 * Fetch mock that records requests and answers each with the same response.
 *
 * @param body - Response body; strings are sent as is, anything else as JSON.
 * @param init - Status and status text. Defaults to HTTP 200.
 * @returns The mock `fetch` and the requests it received.
 */
function mockServer(
  body: unknown,
  init: Readonly<ResponseInit> = {}
): { fetch: typeof globalThis.fetch; requests: RecordedRequest[] } {
  const requests: RecordedRequest[] = []

  return {
    requests,
    fetch: async (input, requestInit) => {
      requests.push({
        url: String(input),
        method: requestInit?.method ?? "GET",
        body: typeof requestInit?.body === "string" ? JSON.parse(requestInit.body) : undefined,
      })

      return new Response(typeof body === "string" ? body : JSON.stringify(body), init)
    },
  }
}

/**
 * Fetch mock that never responds and rejects with `signal.reason` once the signal aborts.
 *
 * @param _input - Request target, ignored.
 * @param init - Request options; only `signal` is used.
 * @returns Promise that settles only on abort.
 */
function hangingFetch(_input: string | URL | Request, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const signal = init?.signal
    if (signal == null) return
    signal.throwIfAborted()
    signal.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
}
