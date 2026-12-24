import { HTTP_EXCEPTION_BRAND } from '../exceptions/http-exception.brand'
import type { HttpException } from '../exceptions/http.exception'
import type { ProblemDetails } from '../types/problem-details.type'
import { isClientErrorStatus, isServerErrorStatus } from './status.utils'

/**
 * Type guard — narrows `unknown` to `HttpException`. Unlike `instanceof`, it also recognizes
 * exceptions created by another installed copy of this package.
 *
 * @example
 * ```ts
 * try { ... } catch (err) {
 *   if (isHttpException(err)) {
 *     console.log(err.problemDetails.status)
 *   }
 * }
 * ```
 */
export function isHttpException(error: unknown): error is HttpException<Record<string, unknown>> {
	return typeof error === 'object' && error !== null && HTTP_EXCEPTION_BRAND in error
}

/**
 * Type guard — narrows to a 4xx `HttpException` (client error). For status codes, use
 * {@link isClientErrorStatus}.
 */
export function isClientError(error: unknown): error is HttpException<Record<string, unknown>> {
	return isHttpException(error) && isClientErrorStatus(error.problemDetails.status)
}

/**
 * Type guard — narrows to a 5xx `HttpException` (server error). For status codes, use
 * {@link isServerErrorStatus}.
 */
export function isServerError(error: unknown): error is HttpException<Record<string, unknown>> {
	return isHttpException(error) && isServerErrorStatus(error.problemDetails.status)
}

/**
 * Extracts the RFC 9457 problem details from any value.
 * Returns `undefined` if the value is not an `HttpException`.
 */
export function getProblemDetails(error: unknown): ProblemDetails | undefined {
	return isHttpException(error) ? error.problemDetails : undefined
}
