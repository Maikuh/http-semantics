import type { HttpExceptionOptions } from '../types/http-exception-options.type'
import type { NoExtensions, ProblemDetails } from '../types/problem-details.type'
import { HTTP_EXCEPTION_BRAND } from './http-exception.brand'

/**
 * Base HTTP exception class, extended by every named HTTP exception.
 *
 * The generic parameter `TExtensions` types the RFC 9457 extension members carried in
 * `problemDetails`. It must be given explicitly to pass any.
 *
 * @example
 * ```ts
 * throw new HttpException<{ balance: number }>({
 *   type: 'https://example.com/problems/out-of-credit',
 *   instance: '/account/12345/msgs/abc',
 *   status: 403,
 *   title: 'You do not have enough credit.',
 *   detail: 'Your current balance is 30, but that costs 50.',
 *   balance: 30,
 * })
 * ```
 */
export class HttpException<
	TExtensions extends Record<string, unknown> = NoExtensions,
> extends Error {
	/** The RFC 9457 problem details, used as the response body. */
	problemDetails: ProblemDetails<TExtensions>

	/** Response header fields to send along with the problem details (e.g. `Retry-After`). */
	headers: Record<string, string>

	constructor(
		problemDetails: ProblemDetails<NoInfer<TExtensions>>,
		options?: HttpExceptionOptions,
	) {
		super(
			`${problemDetails.title} - ${problemDetails.detail}`,
			options && 'cause' in options ? { cause: options.cause } : undefined,
		)

		// Copy so later mutations of the caller's objects don't leak into the exception.
		this.problemDetails = { ...problemDetails }
		this.headers = { ...options?.headers }

		// The base name is explicit so it survives minifiers that rename classes.
		this.name = new.target === HttpException ? 'HttpException' : new.target.name

		// Non-enumerable, so it doesn't show up when the exception is logged or compared.
		Object.defineProperty(this, HTTP_EXCEPTION_BRAND, { value: true })
	}

	/**
	 * Returns an RFC 9457-compliant plain object suitable for JSON serialization.
	 * Allows `JSON.stringify(exception)` to produce the correct problem details body.
	 */
	toJSON(): ProblemDetails<TExtensions> {
		return { ...this.problemDetails }
	}
}
