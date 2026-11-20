import assert from "node:assert/strict"
import { test } from "node:test"
import { LibreTranslateError } from "#/errors/LibreTranslateError.ts"

test("LibreTranslateError keeps the options as fields and the cause", () => {
  const cause = new Error("boom")
  const error = new LibreTranslateError("Failed", {
    endpoint: "/detect",
    status: 500,
    serverMessage: "Internal",
    cause,
  })

  assert.equal(error.name, "LibreTranslateError")
  assert.equal(error.message, "Failed")
  assert.equal(error.endpoint, "/detect")
  assert.equal(error.status, 500)
  assert.equal(error.serverMessage, "Internal")
  assert.equal(error.cause, cause)
})

test("LibreTranslateError fields are undefined without options", () => {
  const error = new LibreTranslateError("Failed")

  assert.equal(error.endpoint, undefined)
  assert.equal(error.status, undefined)
  assert.equal(error.serverMessage, undefined)
  assert.equal(error.cause, undefined)
})

test("LibreTranslateError.default uses the generic message", () => {
  assert.equal(LibreTranslateError.default().message, "LibreTranslate request failed")
  assert.equal(LibreTranslateError.default({ status: 503 }).status, 503)
})

test("LibreTranslateError.fromResponse names the endpoint, the status and the server message", () => {
  const error = LibreTranslateError.fromResponse({
    endpoint: "/translate",
    status: 400,
    serverMessage: "es is not supported",
  })

  assert.equal(error.message, "LibreTranslate /translate failed with HTTP 400: es is not supported")
  assert.equal(error.serverMessage, "es is not supported")
  assert.equal(
    LibreTranslateError.fromResponse({ endpoint: "/languages", status: 502 }).message,
    "LibreTranslate /languages failed with HTTP 502"
  )
})

test("LibreTranslateError.unexpectedBody names the endpoint and keeps the cause", () => {
  const cause = new SyntaxError("Unexpected token")
  const error = LibreTranslateError.unexpectedBody({ endpoint: "/detect", status: 200, cause })

  assert.equal(error.message, "LibreTranslate /detect returned an unexpected body")
  assert.equal(error.status, 200)
  assert.equal(error.cause, cause)
})
