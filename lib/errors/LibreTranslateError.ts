import type { FullyUndefinable } from "@cutticat/types"
import type { LibreTranslateEndpoint } from "../types.ts"

/** Options for {@link LibreTranslateError}. */
export type LibreTranslateErrorOptions = ErrorOptions &
  FullyUndefinable<{
    /** Endpoint that answered, such as `/translate`. */
    endpoint: LibreTranslateEndpoint
    /**
     * HTTP status of the response: `400` for bad input, a limit the server enforces or a missing
     * API key the server requires, `403` for an invalid API key or a banned client, `429` for a
     * rate limit, `5xx` for server failures. A `2xx` status means the body did not parse or
     * validate. `undefined` when a batch answer has the wrong number of items.
     */
    status: number
    /** Message from the `error` field of the response body, such as `es is not supported`. */
    serverMessage: string
  }>

/**
 * Thrown when the LibreTranslate server rejects a request or answers with a body this package
 * cannot read.
 *
 * {@link LibreTranslateError.status} and {@link LibreTranslateError.serverMessage} let a caller
 * tell a rate limit from a bad language code without parsing the message. A body that failed to
 * parse or validate keeps that error as `cause`.
 */
export class LibreTranslateError extends Error {
  // Factories

  /**
   * @param options - Optional endpoint, status, server message and {@link ErrorOptions}.
   * @returns Error with the message `LibreTranslate request failed`.
   */
  static default(options?: Readonly<LibreTranslateErrorOptions>): LibreTranslateError {
    return new LibreTranslateError("LibreTranslate request failed", options)
  }

  /**
   * Builds an error for a response with an error status.
   *
   * @param options - Endpoint, status, the server message when the body has one, and
   * {@link ErrorOptions}.
   * @returns Error such as `LibreTranslate /translate failed with HTTP 400: es is not supported`.
   */
  static fromResponse(
    options: Readonly<LibreTranslateErrorOptions> & {
      endpoint: LibreTranslateEndpoint
      status: number
    }
  ): LibreTranslateError {
    const { endpoint, status, serverMessage } = options
    const message = `LibreTranslate ${endpoint} failed with HTTP ${status}`

    return new LibreTranslateError(
      serverMessage ? `${message}: ${serverMessage}` : message,
      options
    )
  }

  /**
   * Builds an error for a successful response whose body is not JSON or does not have the
   * documented shape. Pass the parse or validation error as `cause`.
   *
   * @param options - Endpoint, status and {@link ErrorOptions}.
   * @returns Error such as `LibreTranslate /translate returned an unexpected body`.
   */
  static unexpectedBody(
    options: Readonly<LibreTranslateErrorOptions> & { endpoint: LibreTranslateEndpoint }
  ): LibreTranslateError {
    return new LibreTranslateError(
      `LibreTranslate ${options.endpoint} returned an unexpected body`,
      options
    )
  }

  // Fields

  override name = "LibreTranslateError"

  /** Endpoint that answered, such as `/translate`. */
  readonly endpoint: LibreTranslateEndpoint | undefined

  /** HTTP status of the response; see {@link LibreTranslateErrorOptions.status}. */
  readonly status: number | undefined

  /** Message from the `error` field of the response body. */
  readonly serverMessage: string | undefined

  // Constructor

  /**
   * @param message - Human-readable error message.
   * @param options - Optional endpoint, status, server message and {@link ErrorOptions}.
   */
  constructor(
    message: string,
    { endpoint, status, serverMessage, ...errorOptions }: Readonly<LibreTranslateErrorOptions> = {}
  ) {
    super(message, errorOptions)
    this.endpoint = endpoint
    this.status = status
    this.serverMessage = serverMessage
  }
}
