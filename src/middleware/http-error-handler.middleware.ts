import { createHttpException } from '../exceptions/create-http-exception'
import type { HttpException } from '../exceptions/http.exception'
import { InternalServerErrorException } from '../exceptions/internal-server-error.exception'
import { PROBLEM_JSON_CONTENT_TYPE } from '../types/problem-json.constant'
import { isHttpException } from '../utils/http.utils'

// Available in every supported runtime, but not part of the ES library types.
declare const console: { error(...data: unknown[]): void }

/** Options shared by the handlers of frameworks without a request logger. */
type LogOptions = {
	/**
	 * Called with every error that results in a 5xx response. Defaults to `console.error`; pass
	 * your own logger, or `() => {}` to disable logging.
	 */
	logError?: (err: unknown) => void
}

function logToConsole(err: unknown): void {
	console.error(err)
}

/**
 * Returns the 500 problem details sent for errors that aren't `HttpException`s.
 * `detail` defaults to the `InternalServerErrorException` one.
 */
function fallbackException(detail: string | undefined): HttpException {
	return new InternalServerErrorException({ type: 'about:blank', detail })
}

function isErrorStatus(status: unknown): status is number {
	return typeof status === 'number' && Number.isInteger(status) && status >= 400 && status < 600
}

/** Fields that frameworks and their plugins (often through `http-errors`) attach to errors. */
type FrameworkError = {
	statusCode?: unknown
	status?: unknown
	headers?: unknown
	expose?: unknown
}

function asFrameworkError(err: unknown): FrameworkError {
	return typeof err === 'object' && err !== null ? err : {}
}

/** Reads the 4xx/5xx status of a framework error, e.g. 413 for oversized bodies. */
function getErrorStatus(err: unknown): number | undefined {
	const { statusCode, status } = asFrameworkError(err)
	return [statusCode, status].find(isErrorStatus)
}

// They describe the body the error was going to be sent with, not the problem details.
const BODY_HEADERS = new Set(['content-encoding', 'content-length', 'content-type'])

function getErrorHeaders(err: unknown): Record<string, string> {
	const { headers } = asFrameworkError(err)
	if (typeof headers !== 'object' || headers === null) return {}
	return Object.fromEntries(
		Object.entries(headers)
			.filter(([name, value]) => {
				const isSupported = typeof value === 'string' || typeof value === 'number'
				return isSupported && !BODY_HEADERS.has(name.toLowerCase())
			})
			.map(([name, value]) => [name, String(value)]),
	)
}

/** Converts a framework error, sending its message only if it's meant for the client. */
function fromFrameworkError(
	err: unknown,
	status: number,
	fallbackDetail: string | undefined,
): HttpException {
	const headers = getErrorHeaders(err)
	if (status >= 500) return createHttpException({ status, detail: fallbackDetail }, { headers })

	const isExposed = err instanceof Error && asFrameworkError(err).expose !== false
	return createHttpException({ status, detail: isExposed ? err.message : undefined }, { headers })
}

/** Leaves out the connection-specific header fields that HTTP/2 and later forbid. */
function getSendableHeaders(
	exception: HttpException,
	httpVersionMajor: number | undefined,
): [name: string, value: string][] {
	const headers = Object.entries(exception.headers)
	if (httpVersionMajor === undefined || httpVersionMajor < 2) return headers
	return headers.filter(([name]) => !['connection', 'upgrade'].includes(name.toLowerCase()))
}

// ─── Express ────────────────────────────────────────────────────────────────

type ExpressNextFn = (err?: unknown) => void
type ExpressRequest = { method: string; url: string; httpVersionMajor?: number }
// Method syntax keeps parameters bivariant so the real framework types are assignable.
type ExpressResponse = {
	headersSent?: boolean
	status(code: number): ExpressResponse
	setHeader(name: string, value: string): unknown
	removeHeader(name: string): unknown
	json(body: unknown): unknown
}

/** Signature of the error handler returned by {@link expressErrorHandler}. */
export type ExpressErrorHandler = (
	err: unknown,
	req: ExpressRequest,
	res: ExpressResponse,
	next: ExpressNextFn,
) => void

/** Options of {@link expressErrorHandler}. */
export type ExpressErrorHandlerOptions = LogOptions & {
	/**
	 * Also respond with problem details to errors that carry a 4xx/5xx `statusCode` or `status`,
	 * such as malformed JSON bodies. Disabled by default.
	 */
	convertFrameworkErrors?: boolean
}

/**
 * Returns a ready-to-use Express error handler that responds with RFC 9457
 * Problem Details JSON (plus `error.headers`) for any `HttpException`, and
 * delegates everything else (or anything raised after the response has
 * started) to the next error handler.
 *
 * @example
 * ```ts
 * import { expressErrorHandler } from 'http-semantics'
 * app.use(expressErrorHandler({ convertFrameworkErrors: true }))
 * ```
 */
export function expressErrorHandler({
	logError = logToConsole,
	convertFrameworkErrors = false,
}: ExpressErrorHandlerOptions = {}): ExpressErrorHandler {
	function toException(err: unknown): HttpException | undefined {
		if (isHttpException(err)) return err
		const status = convertFrameworkErrors ? getErrorStatus(err) : undefined
		return status === undefined ? undefined : fromFrameworkError(err, status, undefined)
	}

	return function httpErrorHandler(err, req, res, next) {
		const exception = toException(err)
		// Headers already sent: Express' default handler must close the connection.
		if (res.headersSent || !exception) {
			next(err)
			return
		}

		const { status } = exception.problemDetails
		if (status >= 500) logError(err)

		// Set for the body that was going to be sent, as Express' default handler assumes too.
		for (const name of ['Content-Encoding', 'Content-Language', 'Content-Range']) {
			res.removeHeader(name)
		}
		for (const [name, value] of getSendableHeaders(exception, req.httpVersionMajor)) {
			res.setHeader(name, value)
		}
		res.setHeader('Content-Type', PROBLEM_JSON_CONTENT_TYPE)
		res.status(status).json(exception.toJSON())
	}
}

// ─── Fastify ─────────────────────────────────────────────────────────────────

type FastifyRequest = {
	raw: { httpVersionMajor: number }
	log: { error(obj: unknown, msg?: string): void; info(obj: unknown, msg?: string): void }
}
type FastifyReply = {
	statusCode: number
	code(status: number): FastifyReply
	header(name: string, value: string): FastifyReply
	send(body: unknown): unknown
}

/** Signature of the error handler returned by {@link fastifyErrorHandler}. */
export type FastifyErrorHandler = (
	err: unknown,
	request: FastifyRequest,
	reply: FastifyReply,
) => void

/**
 * Returns a ready-to-use Fastify error handler that responds with RFC 9457
 * Problem Details JSON (plus `error.headers`) for any `HttpException`.
 * Errors carrying a 4xx/5xx `statusCode` or `status` (such as Fastify's validation
 * errors) are converted to problem details with that status and their `headers`;
 * anything else uses the 4xx/5xx status already set on the reply, or 500.
 *
 * 5xx errors are logged at `error` level and 4xx errors at `info` level,
 * matching Fastify's default error handler.
 *
 * @param fallbackDetail - `detail` sent for 5xx errors that aren't `HttpException`s,
 * so internal error messages are never leaked.
 *
 * @example
 * ```ts
 * import { fastifyErrorHandler } from 'http-semantics'
 * fastify.setErrorHandler(fastifyErrorHandler())
 * ```
 */
export function fastifyErrorHandler(fallbackDetail?: string): FastifyErrorHandler {
	function toException(err: unknown, replyStatus: number): HttpException {
		if (isHttpException(err)) return err
		const errorStatus = getErrorStatus(err)
		if (errorStatus !== undefined) return fromFrameworkError(err, errorStatus, fallbackDetail)

		// The error itself isn't an HTTP one, so its message may be internal.
		return isErrorStatus(replyStatus) && replyStatus < 500
			? createHttpException({ status: replyStatus }, { headers: getErrorHeaders(err) })
			: fallbackException(fallbackDetail)
	}

	return function httpErrorHandler(err, request, reply) {
		const exception = toException(err, reply.statusCode)

		const { status } = exception.problemDetails
		if (status >= 500) request.log.error(err)
		else request.log.info({ err }, err instanceof Error ? err.message : 'Client error')

		for (const [name, value] of getSendableHeaders(exception, request.raw.httpVersionMajor)) {
			reply.header(name, value)
		}
		reply.code(status).header('Content-Type', PROBLEM_JSON_CONTENT_TYPE).send(exception.toJSON())
	}
}

// ─── Hono ────────────────────────────────────────────────────────────────────

type HonoContext<TResponse> = {
	body(data: string, status: number, headers: Record<string, string>): TResponse
	newResponse(data: null, init: object): unknown
}

/**
 * Signature of the error handler returned by {@link honoErrorHandler}. `TResponse` is inferred
 * from `app.onError`, so no DOM `Response` type is required by this library.
 */
export type HonoErrorHandler<TResponse> = (err: unknown, c: HonoContext<TResponse>) => TResponse

/** Options of {@link honoErrorHandler}. */
export type HonoErrorHandlerOptions = LogOptions & {
	/**
	 * `detail` sent for errors that aren't `HttpException`s, so internal error messages are
	 * never leaked.
	 */
	fallbackDetail?: string
}

/**
 * Hono's own `HTTPException` (thrown by e.g. `basicAuth` or `bodyLimit`) already
 * knows how to render itself, including headers such as `WWW-Authenticate`.
 */
function hasGetResponse(err: unknown): err is { getResponse(): { body: null } } {
	return (
		typeof err === 'object' &&
		err !== null &&
		'getResponse' in err &&
		typeof err.getResponse === 'function'
	)
}

/**
 * Returns a ready-to-use Hono error handler that responds with RFC 9457
 * Problem Details JSON (plus `error.headers`) for any `HttpException`, lets
 * Hono's own `HTTPException` render its response, and responds with 500
 * problem details for other errors.
 *
 * @param options - {@link HonoErrorHandlerOptions}, or just the `fallbackDetail`.
 *
 * @example
 * ```ts
 * import { honoErrorHandler } from 'http-semantics'
 * app.onError(honoErrorHandler())
 * ```
 */
export function honoErrorHandler<TResponse>(
	options: string | HonoErrorHandlerOptions = {},
): HonoErrorHandler<TResponse> {
	const { fallbackDetail, logError = logToConsole } =
		typeof options === 'string' ? { fallbackDetail: options } : options

	return function httpErrorHandler(err, c) {
		if (!isHttpException(err) && hasGetResponse(err)) {
			const response = err.getResponse()
			// Unlike the response itself, this keeps headers set earlier through `c.header()`.
			return c.newResponse(response.body, response) as TResponse
		}

		const exception = isHttpException(err) ? err : fallbackException(fallbackDetail)
		const { status } = exception.problemDetails
		if (status >= 500) logError(err)

		return c.body(JSON.stringify(exception), status, {
			...exception.headers,
			'Content-Type': PROBLEM_JSON_CONTENT_TYPE,
		})
	}
}
