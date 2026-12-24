import type { HttpExceptionOptions } from '../types/http-exception-options.type'
import type { HttpStatusCode } from '../types/http-status-code.type'
import type { ProblemDetails, ProblemDetailsWithSomeDefaults } from '../types/problem-details.type'

/**
 * Builds a full problem details object for a named exception, applying its status and
 * default `title`/`detail`. Not part of the public API.
 *
 * @internal
 */
export function buildProblemDetails<TExtensions extends Record<string, unknown>>(
	input: ProblemDetailsWithSomeDefaults<TExtensions>,
	status: HttpStatusCode,
	defaultTitle: string,
	defaultDetail: string,
): ProblemDetails<TExtensions> {
	// `status` is owned by the exception class, so a caller-provided one is dropped.
	const { type, instance, title, detail, status: _status, ...extensions } = input
	return {
		type,
		status,
		title: title || defaultTitle,
		detail: detail ?? defaultDetail,
		...(instance === undefined ? {} : { instance }),
		...extensions,
	} as ProblemDetails<TExtensions>
}

/**
 * Merges header records, comparing names case-insensitively. Values in `overrides` win, and
 * undefined ones are skipped. Not part of the public API.
 *
 * @internal
 */
export function mergeHeaders(
	base: Record<string, string> | undefined,
	overrides: Record<string, string | undefined> | undefined,
): Record<string, string> {
	const merged: Record<string, string> = { ...base }
	for (const [name, value] of Object.entries(overrides ?? {})) {
		if (value === undefined) continue
		for (const existing of Object.keys(merged)) {
			if (existing.toLowerCase() === name.toLowerCase()) delete merged[existing]
		}
		merged[name] = value
	}
	return merged
}

/**
 * Merges header values derived from typed options (e.g. `retryAfter`) into
 * `options.headers`. Not part of the public API.
 *
 * @internal
 */
export function withHeaders(
	options: HttpExceptionOptions,
	headers: Record<string, string | undefined>,
): HttpExceptionOptions {
	return { ...options, headers: mergeHeaders(options.headers, headers) }
}

/**
 * Formats a `Retry-After` value as delay-seconds or an HTTP-date.
 *
 * @internal
 */
export function formatRetryAfter(retryAfter: number | Date | undefined): string | undefined {
	if (retryAfter === undefined) return undefined
	if (retryAfter instanceof Date) {
		if (Number.isNaN(retryAfter.getTime())) throw new RangeError('retryAfter is an invalid date')
		return retryAfter.toUTCString()
	}
	if (!Number.isFinite(retryAfter) || retryAfter < 0) {
		throw new RangeError(`retryAfter must be a non-negative number of seconds, got ${retryAfter}`)
	}
	return String(Math.ceil(retryAfter))
}

/**
 * Formats an unsatisfied-range `Content-Range` value: `bytes`, `*`, `/` and the length.
 *
 * @internal
 */
export function formatUnsatisfiedRange(completeLength: number | undefined): string | undefined {
	if (completeLength === undefined) return undefined
	if (!Number.isSafeInteger(completeLength) || completeLength < 0) {
		throw new RangeError(`completeLength must be a non-negative integer, got ${completeLength}`)
	}
	return `bytes */${completeLength}`
}

/**
 * Joins list-based header values (e.g. `WWW-Authenticate`). Returns `undefined` for empty ones,
 * which these headers don't allow.
 *
 * @internal
 */
export function joinHeaderValues(
	value: string | readonly string[] | undefined,
): string | undefined {
	return (typeof value === 'string' ? value : value?.join(', ')) || undefined
}
