// Generates `src/exceptions/<name>.exception.ts` for every named exception, and their table in the docs.
// Edit `definitions` and run `bun run generate`; don't edit the generated files.
import { HttpStatusPhrase } from '../src/enums/http-status-phrase.enum'
import { HttpStatus } from '../src/enums/http-status.enum'

type Definition = {
	key: keyof typeof HttpStatusPhrase
	/** RFC and section defining the status code, relative to https://www.rfc-editor.org/rfc/. */
	rfc: string
	/** Default `detail`. */
	detail: string
	/** Typed option that sets response headers; `headers` is the source of the header record. */
	option?: { name: string; type: string; headers: string }
}

const definitions: Definition[] = [
	{
		key: 'BAD_REQUEST',
		rfc: 'rfc9110#section-15.5.1',
		detail:
			'The server cannot or will not process the request due to something that is perceived to be a client error.',
	},
	{
		key: 'UNAUTHORIZED',
		rfc: 'rfc9110#section-15.5.2',
		detail: 'The request lacks valid authentication credentials for the target resource.',
		option: {
			name: 'wwwAuthenticate',
			type: 'UnauthorizedOptions',
			headers: `{ 'WWW-Authenticate': joinHeaderValues(wwwAuthenticate) }`,
		},
	},
	{
		key: 'FORBIDDEN',
		rfc: 'rfc9110#section-15.5.4',
		detail: 'You do not have permission to access this resource.',
	},
	{
		key: 'NOT_FOUND',
		rfc: 'rfc9110#section-15.5.5',
		detail: 'The requested resource could not be found.',
	},
	{
		key: 'METHOD_NOT_ALLOWED',
		rfc: 'rfc9110#section-15.5.6',
		detail: 'The method specified in the request is not supported for the resource.',
		option: {
			name: 'allow',
			type: 'MethodNotAllowedOptions',
			headers: `{ Allow: allow?.join(', ') }`,
		},
	},
	{
		key: 'NOT_ACCEPTABLE',
		rfc: 'rfc9110#section-15.5.7',
		detail:
			'The target resource does not have a current representation that would be acceptable to the user agent.',
	},
	{
		key: 'PROXY_AUTHENTICATION_REQUIRED',
		rfc: 'rfc9110#section-15.5.8',
		detail: 'The client needs to authenticate itself in order to use a proxy for this request.',
		option: {
			name: 'proxyAuthenticate',
			type: 'ProxyAuthenticationRequiredOptions',
			headers: `{ 'Proxy-Authenticate': joinHeaderValues(proxyAuthenticate) }`,
		},
	},
	{
		key: 'REQUEST_TIMEOUT',
		rfc: 'rfc9110#section-15.5.9',
		detail:
			'The server did not receive a complete request message within the time that it was prepared to wait.',
	},
	{
		key: 'CONFLICT',
		rfc: 'rfc9110#section-15.5.10',
		detail:
			'The request could not be completed due to a conflict with the current state of the resource.',
	},
	{
		key: 'GONE',
		rfc: 'rfc9110#section-15.5.11',
		detail: 'The requested resource is no longer available and likely to not be available again.',
	},
	{
		key: 'LENGTH_REQUIRED',
		rfc: 'rfc9110#section-15.5.12',
		detail:
			'The request did not specify the length of its content, which is required by the resource.',
	},
	{
		key: 'PRECONDITION_FAILED',
		rfc: 'rfc9110#section-15.5.13',
		detail: 'One or more conditions given in the request header fields evaluated to false.',
	},
	{
		key: 'CONTENT_TOO_LARGE',
		rfc: 'rfc9110#section-15.5.14',
		detail: 'The request content is larger than the server is willing or able to process.',
		option: {
			name: 'retryAfter',
			type: 'RetryAfterOptions',
			headers: `{ 'Retry-After': formatRetryAfter(retryAfter) }`,
		},
	},
	{
		key: 'URI_TOO_LONG',
		rfc: 'rfc9110#section-15.5.15',
		detail: 'The target URI is longer than the server is willing to interpret.',
	},
	{
		key: 'UNSUPPORTED_MEDIA_TYPE',
		rfc: 'rfc9110#section-15.5.16',
		detail: 'The content is in a format not supported by this method on the target resource.',
	},
	{
		key: 'RANGE_NOT_SATISFIABLE',
		rfc: 'rfc9110#section-15.5.17',
		detail: 'The requested range cannot be satisfied.',
		option: {
			name: 'completeLength',
			type: 'RangeNotSatisfiableOptions',
			headers: `{ 'Content-Range': formatUnsatisfiedRange(completeLength) }`,
		},
	},
	{
		key: 'EXPECTATION_FAILED',
		rfc: 'rfc9110#section-15.5.18',
		detail: "The expectation given in the request's Expect header field could not be met.",
	},
	{
		key: 'MISDIRECTED_REQUEST',
		rfc: 'rfc9110#section-15.5.20',
		detail:
			'The request was directed at a server that is unable or unwilling to produce an authoritative response for the target URI.',
	},
	{
		key: 'UNPROCESSABLE_CONTENT',
		rfc: 'rfc9110#section-15.5.21',
		detail:
			'The content type and syntax of the request are correct, but the server is unable to process the contained instructions.',
	},
	{
		key: 'UPGRADE_REQUIRED',
		rfc: 'rfc9110#section-15.5.22',
		detail:
			'The server refuses to perform the request using the current protocol but might be willing to do so after upgrading to a different protocol.',
		option: {
			name: 'upgrade',
			type: 'UpgradeRequiredOptions',
			headers: `{ Upgrade: joinHeaderValues(upgrade), Connection: upgrade?.length ? 'Upgrade' : undefined }`,
		},
	},
	{
		key: 'PRECONDITION_REQUIRED',
		rfc: 'rfc6585#section-3',
		detail: 'The server requires the request to be conditional.',
	},
	{
		key: 'TOO_MANY_REQUESTS',
		rfc: 'rfc6585#section-4',
		detail: 'The user has sent too many requests in a given amount of time.',
		option: {
			name: 'retryAfter',
			type: 'RetryAfterOptions',
			headers: `{ 'Retry-After': formatRetryAfter(retryAfter) }`,
		},
	},
	{
		key: 'REQUEST_HEADER_FIELDS_TOO_LARGE',
		rfc: 'rfc6585#section-5',
		detail:
			'The server is unwilling to process the request because its header fields are too large.',
	},
	{
		key: 'UNAVAILABLE_FOR_LEGAL_REASONS',
		rfc: 'rfc7725#section-3',
		detail: 'The server is denying access to the resource as a consequence of a legal demand.',
	},
	{
		key: 'INTERNAL_SERVER_ERROR',
		rfc: 'rfc9110#section-15.6.1',
		detail:
			'The server encountered an unexpected condition that prevented it from fulfilling the request.',
	},
	{
		key: 'NOT_IMPLEMENTED',
		rfc: 'rfc9110#section-15.6.2',
		detail: 'The server does not support the functionality required to fulfill the request.',
	},
	{
		key: 'BAD_GATEWAY',
		rfc: 'rfc9110#section-15.6.3',
		detail:
			'The server received an invalid response from the upstream server while acting as a gateway or proxy.',
	},
	{
		key: 'SERVICE_UNAVAILABLE',
		rfc: 'rfc9110#section-15.6.4',
		detail:
			'The server is currently unable to handle the request due to a temporary overload or scheduled maintenance.',
		option: {
			name: 'retryAfter',
			type: 'RetryAfterOptions',
			headers: `{ 'Retry-After': formatRetryAfter(retryAfter) }`,
		},
	},
	{
		key: 'GATEWAY_TIMEOUT',
		rfc: 'rfc9110#section-15.6.5',
		detail:
			'The server did not receive a timely response from an upstream server while acting as a gateway or proxy.',
	},
	{
		key: 'HTTP_VERSION_NOT_SUPPORTED',
		rfc: 'rfc9110#section-15.6.6',
		detail: 'The HTTP version used in the request is not supported by the server.',
	},
	{
		key: 'NETWORK_AUTHENTICATION_REQUIRED',
		rfc: 'rfc6585#section-6',
		detail: 'The client needs to authenticate to gain network access.',
	},
]

const HEADER_HELPERS = ['formatRetryAfter', 'formatUnsatisfiedRange', 'joinHeaderValues']

function toClassName(key: Definition['key']): string {
	const words = key.toLowerCase().split('_')
	return `${words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('')}Exception`
}

function render({ key, rfc, detail, option }: Definition): { fileName: string; source: string } {
	const className = toClassName(key)
	const optionsType = option?.type ?? 'HttpExceptionOptions'
	const helpers = option
		? [...HEADER_HELPERS.filter((helper) => option.headers.includes(helper)), 'withHeaders']
		: []

	const source = `// Generated by scripts/generate-exceptions.ts. Do not edit.
import { HttpStatusPhrase } from '../enums/http-status-phrase.enum'
import { HttpStatus } from '../enums/http-status.enum'
import type { ${optionsType} } from '../types/http-exception-options.type'
import type { NoExtensions, ProblemDetailsWithSomeDefaults } from '../types/problem-details.type'
import { HttpException } from './http.exception'
import { ${['buildProblemDetails', ...helpers].join(', ')} } from './problem-details.builder'

/**
 * ${HttpStatus[key]} ${HttpStatusPhrase[key]}
 *
 * @see https://www.rfc-editor.org/rfc/${rfc}
 */
export class ${className}<
	TExtensions extends Record<string, unknown> = NoExtensions,
> extends HttpException<TExtensions> {
	constructor(
		problemDetails: ProblemDetailsWithSomeDefaults<NoInfer<TExtensions>>,
		${option ? `{ ${option.name}, ...options }: ${optionsType} = {}` : `options?: ${optionsType}`},
	) {
		super(
			buildProblemDetails(
				problemDetails,
				HttpStatus.${key},
				HttpStatusPhrase.${key},
				${JSON.stringify(detail)},
			),
			${option ? `withHeaders(options, ${option.headers})` : 'options'},
		)

		// Survives minifiers that rename classes, while subclasses keep their own name.
		if (new.target === ${className}) this.name = '${className}'
	}
}
`
	return { fileName: `${key.toLowerCase().replaceAll('_', '-')}.exception.ts`, source }
}

function renderDocsTable(): string {
	const rows = definitions.map(({ key, rfc, option }) => {
		const status = `[${HttpStatus[key]}](https://www.rfc-editor.org/rfc/${rfc})`
		const optionCell = option ? `\`${option.name}\`` : ''
		return `| ${status} | \`${toClassName(key)}\` | ${HttpStatusPhrase[key]} | ${optionCell} |`
	})
	return `<!-- Generated by scripts/generate-exceptions.ts. Do not edit. -->

| Status | Exception | Title | Option |
| --- | --- | --- | --- |
${rows.join('\n')}
`
}

const outputDir = new URL('../src/exceptions/', import.meta.url)
const docsTable = new URL('../docs/reference/_exceptions-table.md', import.meta.url)
await Promise.all([
	...definitions.map((definition) => {
		const { fileName, source } = render(definition)
		return Bun.write(new URL(fileName, outputDir), source)
	}),
	Bun.write(docsTable, renderDocsTable()),
])
