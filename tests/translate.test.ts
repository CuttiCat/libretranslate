import { test } from "node:test"
import assert from "node:assert"
import { translate } from "#/functions.ts"

test("translate function exists and is callable", () => {
  assert.strictEqual(typeof translate, "function")
})

test("translate throws Error on 400 status", async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ error: "Invalid request" }), {
      status: 400,
      statusText: "Bad Request",
      headers: { "Content-Type": "application/json" },
    })

  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("400"))
    assert(error.message.includes("Bad Request"))
  }
})

test("translate throws Error on 403 status", async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 403,
      statusText: "Forbidden",
      headers: { "Content-Type": "application/json" },
    })

  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("403"))
    assert(error.message.includes("Forbidden"))
  }
})

test("translate throws Error on 429 status", async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
      status: 429,
      statusText: "Too Many Requests",
      headers: { "Content-Type": "application/json" },
    })

  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("429"))
    assert(error.message.includes("Too Many Requests"))
  }
})

test("translate throws Error on 500 status", async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ error: "Translation error" }), {
      status: 500,
      statusText: "Internal Server Error",
      headers: { "Content-Type": "application/json" },
    })

  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("500"))
    assert(error.message.includes("Internal Server Error"))
  }
})

test("translate throws Error on non-JSON error response", async () => {
  const mockFetch = async () =>
    new Response("Internal Server Error", {
      status: 500,
      statusText: "Internal Server Error",
      headers: { "Content-Type": "text/plain" },
    })

  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("500"))
    assert(error.message.includes("Internal Server Error"))
  }
})

test("translate returns correct response structure on success", async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        translatedText: "Привет",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )

  const result = await translate({
    text: "Hello",
    source: "en",
    target: "ru",
    fetch: mockFetch,
  })

  assert.strictEqual(result.translatedText, "Привет")
  assert.strictEqual(typeof result.translatedText, "string")
})

test("translate includes detectedLanguage when using auto-detection", async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        translatedText: "Hello",
        detectedLanguage: {
          code: "fr",
          confidence: 0.95,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )

  const result = await translate({
    text: "Bonjour",
    source: "auto",
    target: "en",
    fetch: mockFetch,
  })

  assert.strictEqual(result.translatedText, "Hello")
  assert(result.detectedLanguage !== undefined)
  assert.strictEqual(result.detectedLanguage.code, "fr")
  assert.strictEqual(result.detectedLanguage.confidence, 0.95)
})

test("translate includes alternatives when requested", async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        translatedText: "Привет",
        alternatives: ["Здравствуй", "Приветствую"],
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )

  const result = await translate({
    text: "Hello",
    source: "en",
    target: "ru",
    alternatives: 2,
    fetch: mockFetch,
  })

  assert.strictEqual(result.translatedText, "Привет")
  assert(result.alternatives !== undefined)
  assert.strictEqual(result.alternatives.length, 2)
  assert.strictEqual(result.alternatives[0], "Здравствуй")
  assert.strictEqual(result.alternatives[1], "Приветствую")
})

test("translate uses custom baseUrl from options", async () => {
  let calledUrl = ""

  const mockFetch = async (input: string | URL | Request) => {
    if (typeof input === "string") {
      calledUrl = input
    } else if (input instanceof URL) {
      calledUrl = input.toString()
    } else {
      calledUrl = input.url
    }

    return new Response(
      JSON.stringify({
        translatedText: "Test",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )
  }

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    baseUrl: "https://custom-translate.example.com",
    fetch: mockFetch,
  })

  assert(calledUrl.startsWith("https://custom-translate.example.com"))
  assert(calledUrl.includes("/translate"))
})

test("translate uses apiKey from options", async () => {
  let requestBody = ""

  const mockFetch = async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.body) {
      requestBody = init.body as string
    }

    return new Response(
      JSON.stringify({
        translatedText: "Test",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )
  }

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    apiKey: "test-api-key",
    fetch: mockFetch,
  })

  const body = JSON.parse(requestBody) as {
    api_key?: string
    q?: string
    source?: string
    target?: string
  }
  assert.strictEqual(body.api_key, "test-api-key")
  assert.strictEqual(body.q, "test")
  assert.strictEqual(body.source, "en")
  assert.strictEqual(body.target, "ru")
})

test("translate includes format in request body when specified", async () => {
  let requestBody = ""

  const mockFetch = async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.body) {
      requestBody = init.body as string
    }

    return new Response(
      JSON.stringify({
        translatedText: "Test",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )
  }

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    format: "html",
    fetch: mockFetch,
  })

  const body = JSON.parse(requestBody) as { format?: string }
  assert.strictEqual(body.format, "html")
})

test("translate includes alternatives in request body when greater than 0", async () => {
  let requestBody = ""

  const mockFetch = async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.body) {
      requestBody = init.body as string
    }

    return new Response(
      JSON.stringify({
        translatedText: "Test",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )
  }

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    alternatives: 3,
    fetch: mockFetch,
  })

  const body = JSON.parse(requestBody) as { alternatives?: number }
  assert.strictEqual(body.alternatives, 3)
})

test("translate does not include alternatives in request body when 0", async () => {
  let requestBody = ""

  const mockFetch = async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.body) {
      requestBody = init.body as string
    }

    return new Response(
      JSON.stringify({
        translatedText: "Test",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )
  }

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    alternatives: 0,
    fetch: mockFetch,
  })

  const body = JSON.parse(requestBody) as { alternatives?: number }
  assert.strictEqual(body.alternatives, undefined)
})

test("translate throws Error when alternatives is negative", async () => {
  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      alternatives: -1,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("alternatives"))
    assert(error.message.includes("zero or positive"))
  }
})

test("translate throws Error when alternatives is not an integer", async () => {
  try {
    await translate({
      text: "test",
      source: "en",
      target: "ru",
      alternatives: 1.5,
    })
    assert.fail("Should have thrown Error")
  } catch (error) {
    assert(error instanceof Error)
    assert(error.message.includes("alternatives"))
    assert(error.message.includes("integer"))
  }
})

test("translate validates response schema", async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        translatedText: "Test",
        invalidField: "should not be here",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    )

  const result = await translate({
    text: "test",
    source: "en",
    target: "ru",
    fetch: mockFetch,
  })

  assert.strictEqual(result.translatedText, "Test")
  assert.strictEqual("invalidField" in result, false)
})

test("translate rejects with the signal reason when aborted before the call", async () => {
  let called = false
  const mockFetch = async () => {
    called = true
    return new Response(JSON.stringify({ translatedText: "Test" }), { status: 200 })
  }
  const reason = new Error("cancelled by caller")

  await assert.rejects(
    translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: mockFetch,
      signal: AbortSignal.abort(reason),
    }),
    error => error === reason
  )
  assert.strictEqual(called, false)
})

test("translate rejects with the signal reason when aborted mid-request", async () => {
  const controller = new AbortController()
  const reason = new Error("cancelled by caller")
  const promise = translate({
    text: "test",
    source: "en",
    target: "ru",
    fetch: hangingFetch,
    signal: controller.signal,
  })

  controller.abort(reason)

  await assert.rejects(promise, error => error === reason)
})

test("translate rejects with TimeoutError when AbortSignal.timeout fires", async () => {
  await assert.rejects(
    translate({
      text: "test",
      source: "en",
      target: "ru",
      fetch: hangingFetch,
      signal: AbortSignal.timeout(10),
    }),
    { name: "TimeoutError" }
  )
})

test("translate passes the signal to fetch", async () => {
  let receivedSignal: AbortSignal | null | undefined
  const mockFetch = async (_input: string | URL | Request, init?: RequestInit) => {
    receivedSignal = init?.signal
    return new Response(JSON.stringify({ translatedText: "Test" }), { status: 200 })
  }
  const controller = new AbortController()

  await translate({
    text: "test",
    source: "en",
    target: "ru",
    fetch: mockFetch,
    signal: controller.signal,
  })

  assert.strictEqual(receivedSignal, controller.signal)
})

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
