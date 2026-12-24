# http-semantics

[![npm version](https://img.shields.io/npm/v/http-semantics?logo=npm)](https://www.npmjs.com/package/http-semantics)
[![npm downloads](https://img.shields.io/npm/dm/http-semantics)](https://www.npmjs.com/package/http-semantics)
[![types](https://img.shields.io/npm/types/http-semantics)](https://www.npmjs.com/package/http-semantics)
[![bundle size](https://deno.bundlejs.com/badge?q=http-semantics&treeshake=[*])](https://bundlejs.com/?q=http-semantics&treeshake=[*])
[![CI](https://github.com/Maikuh/http-semantics/actions/workflows/ci.yml/badge.svg)](https://github.com/Maikuh/http-semantics/actions/workflows/ci.yml)
[![Release](https://github.com/Maikuh/http-semantics/actions/workflows/release-and-publish.yml/badge.svg)](https://github.com/Maikuh/http-semantics/actions/workflows/release-and-publish.yml)
[![license](https://img.shields.io/npm/l/http-semantics)](LICENSE)

Zero-dependency TypeScript library that helps build HTTP APIs by providing exception classes (for 4xx
and 5xx status codes), status code / reason phrase enums, and ready-made error handlers for
Express, Fastify and Hono, based on the following RFCs:

- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) (HTTP Semantics - Standard)
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) (Problem Details for HTTP APIs - Proposed Standard)
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) (Additional HTTP Status Codes - Proposed Standard)
- [RFC 7725](https://www.rfc-editor.org/rfc/rfc7725) (451 Unavailable For Legal Reasons - Proposed Standard)

## Installation

```bash
npm i http-semantics
```

```bash
pnpm add http-semantics
```

```bash
yarn add http-semantics
```

```bash
bun add http-semantics
```

Requires Node.js 22 or later (or any modern runtime: Bun, Deno, browsers, edge workers). The package
is ESM-only; it can still be loaded with `require()` on Node.js 22.12+, which supports
`require(esm)`. See the [changelog](CHANGELOG.md) for breaking changes between versions.

## Usage

### HTTP exceptions

Every named exception extends `HttpException`, which extends the global `Error`; they're meant to be
`throw`n. The constructor takes an RFC 9457 problem details object:

- `type` is **required**, since it identifies the problem type (use `'about:blank'` when the status
  code says it all).
- `instance` (a URI identifying this specific occurrence) is optional.
- `title` defaults to the status reason phrase and `detail` to a generic description.
- `status` is always set by the class.
- Any other member is an RFC 9457 _extension member_, declared through a type argument.

```ts
import { BadRequestException, isHttpException } from 'http-semantics'

type ValidationErrors = { errors: { field: string; message: string }[] }

try {
	throw new BadRequestException<ValidationErrors>({
		type: 'https://problems-registry.smartbear.com/missing-body-property',
		instance: '/0cb0814e-c51f-4295-85e0-fad0bd2330d5',
		title: 'Missing body property',
		detail: 'The request is missing an expected body property.',
		// Extension members provide more context
		errors: [{ field: 'name', message: 'The body property "name" is required' }],
	})
} catch (error) {
	if (isHttpException(error)) {
		console.log(error.problemDetails) // also what JSON.stringify(error) returns
	}
}
```

#### Typed extension members

Extension members need a type argument, which also types them on `problemDetails`. Without it,
undeclared members are type errors, so typos such as `detial` are caught:

```ts
import { UnprocessableContentException } from 'http-semantics'

type ValidationErrors = { errors: { field: string; message: string }[] }

const error = new UnprocessableContentException<ValidationErrors>({
	type: 'https://example.com/problems/validation',
	instance: '/users',
	errors: [{ field: 'email', message: 'Invalid email' }],
})

error.problemDetails.errors[0]?.field // string
```

#### Custom exceptions

Extend any exception to model your own errors. `name` is taken from your class:

```ts
class UserNotFoundException extends NotFoundException {
	constructor(id: string) {
		super({ type: '/problems/user-not-found', detail: `User ${id} does not exist.` })
	}
}
```

#### Error chaining

Every exception accepts an optional second argument with a `cause`, just like `Error`:

```ts
try {
	await db.users.insert(user)
} catch (cause) {
	throw new ConflictException(
		{ type: '/problems/duplicate-user', instance: `/users/${id}` },
		{ cause },
	)
}
```

#### Response headers

Some status codes come with header fields that RFC 9110 requires or recommends. The related
exceptions accept them as typed options, and every exception accepts arbitrary `headers`. They're
exposed as `error.headers` (not part of the JSON body) and sent by the bundled framework handlers.

```ts
new UnauthorizedException(problem, { wwwAuthenticate: 'Bearer realm="api"' }) // WWW-Authenticate
new ProxyAuthenticationRequiredException(problem, { proxyAuthenticate: 'Basic realm="proxy"' }) // Proxy-Authenticate
new MethodNotAllowedException(problem, { allow: ['GET', 'HEAD'] }) // Allow: GET, HEAD
new UpgradeRequiredException(problem, { upgrade: ['HTTP/3.0'] }) // Upgrade, and Connection: Upgrade
new RangeNotSatisfiableException(problem, { completeLength: 1024 }) // Content-Range: bytes */1024
new TooManyRequestsException(problem, { retryAfter: 30 }) // Retry-After: 30
new ServiceUnavailableException(problem, { retryAfter: new Date('2030-01-01') }) // Retry-After: <HTTP-date>
new ContentTooLargeException(problem, { retryAfter: 60 }) // Retry-After: 60

new NotFoundException(problem, { headers: { 'Cache-Control': 'no-store' } }) // any header
```

#### Creating exceptions dynamically

`createHttpException` returns the named exception for a status code, falling back to a plain
`HttpException` for codes without one (e.g. 418). `type` defaults to `'about:blank'`.

```ts
import { createHttpException, NotFoundException } from 'http-semantics'

const error = createHttpException({ status: 404, detail: 'No such user.' })
error instanceof NotFoundException // true
```

On the client side, `httpExceptionFromResponse` rebuilds an exception from a `fetch` response. It
parses problem details bodies, falls back to the status code for anything else, and copies
`Retry-After`, `Allow`, `Content-Range`, `WWW-Authenticate`, `Proxy-Authenticate` and `Upgrade` to
`error.headers`:

```ts
import { httpExceptionFromResponse, TooManyRequestsException } from 'http-semantics'

const res = await fetch('https://api.example.com/users/1')
if (!res.ok) {
	const error = await httpExceptionFromResponse(res)
	if (error instanceof TooManyRequestsException) {
		console.log(`Retry after: ${error.headers['Retry-After']}`) // seconds or an HTTP-date
	}
	throw error
}
```

It rejects with the original error if the body can't be read, and cancels non-JSON bodies (clone the
response first if you need them).

> [!WARNING]
> Don't rethrow this exception from a server's request handler. Its details and headers describe the
> upstream API, and the framework handlers would send them to your own clients. Wrap it instead:
>
> ```ts
> throw new BadGatewayException({ type: 'about:blank' }, { cause: error })
> ```

#### Available exceptions

| Status | Exception                              | Status | Exception                                |
| ------ | -------------------------------------- | ------ | ---------------------------------------- |
| 400    | `BadRequestException`                  | 417    | `ExpectationFailedException`             |
| 401    | `UnauthorizedException`                | 421    | `MisdirectedRequestException`            |
| 403    | `ForbiddenException`                   | 422    | `UnprocessableContentException`          |
| 404    | `NotFoundException`                    | 426    | `UpgradeRequiredException`               |
| 405    | `MethodNotAllowedException`            | 428    | `PreconditionRequiredException`          |
| 406    | `NotAcceptableException`               | 429    | `TooManyRequestsException`               |
| 407    | `ProxyAuthenticationRequiredException` | 431    | `RequestHeaderFieldsTooLargeException`   |
| 408    | `RequestTimeoutException`              | 451    | `UnavailableForLegalReasonsException`    |
| 409    | `ConflictException`                    | 500    | `InternalServerErrorException`           |
| 410    | `GoneException`                        | 501    | `NotImplementedException`                |
| 411    | `LengthRequiredException`              | 502    | `BadGatewayException`                    |
| 412    | `PreconditionFailedException`          | 503    | `ServiceUnavailableException`            |
| 413    | `ContentTooLargeException`             | 504    | `GatewayTimeoutException`                |
| 414    | `UriTooLongException`                  | 505    | `HttpVersionNotSupportedException`       |
| 415    | `UnsupportedMediaTypeException`        | 511    | `NetworkAuthenticationRequiredException` |
| 416    | `RangeNotSatisfiableException`         |        |                                          |

> Codes that RFC 9110 marks as reserved or unused have no exception (402 Payment Required,
> 418 (Unused)). For any other code (e.g. 423 Locked), use `createHttpException`, or throw
> `HttpException` directly with a full problem details object.

### Framework error handlers

Each handler responds with the problem details as the body, the exception's `headers`, and
`Content-Type: application/problem+json`. They only rely on the parts of each framework's API they
use, so no framework is a dependency of this package. They're tested with Express 4 and 5, Fastify 5
and Hono 4 and 5.

#### Express

```ts
import { expressErrorHandler } from 'http-semantics'

// Register after your routes. Non-HttpException errors are passed to `next(err)`.
app.use(expressErrorHandler())
```

| Option                   | Default         | Description                                                                                                             |
| ------------------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `logError`               | `console.error` | Called with every error answered with a 5xx response.                                                                   |
| `convertFrameworkErrors` | `false`         | Also convert errors with a 4xx/5xx `statusCode` or `status`, such as malformed JSON bodies, instead of delegating them. |

#### Fastify

```ts
import { fastifyErrorHandler } from 'http-semantics'

fastify.setErrorHandler(fastifyErrorHandler())
```

Errors that carry a 4xx/5xx `statusCode` or `status` (such as Fastify's schema validation errors)
keep their status and `headers`, and are converted to problem details. Their message is sent for 4xx
statuses, unless they have `expose: false`. Any other error uses the 4xx/5xx status already set on the
reply, or `500`. Internal error messages are never sent for 5xx responses; pass a string as the first
argument to customize their `detail`. Errors are logged through `request.log`.

#### Hono

```ts
import { honoErrorHandler } from 'http-semantics'

app.onError(honoErrorHandler())
```

Hono's own `HTTPException` (thrown by middleware such as `basicAuth` or `bodyLimit`) keeps its
original response. Any other error becomes a `500` problem details response without the internal
error message.

| Option           | Default                   | Description                                           |
| ---------------- | ------------------------- | ----------------------------------------------------- |
| `logError`       | `console.error`           | Called with every error answered with a 5xx response. |
| `fallbackDetail` | A generic 500 description | `detail` of errors that aren't `HttpException`s.      |

#### Other frameworks

```ts
import { isHttpException, PROBLEM_JSON_CONTENT_TYPE } from 'http-semantics'

if (isHttpException(error)) {
	const headers = new Headers(error.headers)
	headers.set('Content-Type', PROBLEM_JSON_CONTENT_TYPE)
	return new Response(JSON.stringify(error), { status: error.problemDetails.status, headers })
}
```

### Enums

```ts
import { HttpStatus, HttpStatusPhrase } from 'http-semantics'

HttpStatus.NOT_FOUND // 404
HttpStatusPhrase.NOT_FOUND // "Not Found"
```

### Utilities

```ts
import {
	getProblemDetails,
	getStatusPhrase,
	isClientError,
	isClientErrorStatus,
	isHttpException,
	isHttpStatusCode,
	isInformational,
	isRedirect,
	isServerError,
	isServerErrorStatus,
	isSuccess,
} from 'http-semantics'

isHttpException(error) // like `instanceof HttpException`, but works across package copies
isClientError(error) // HttpException with a 4xx status
isServerError(error) // HttpException with a 5xx status
getProblemDetails(error) // ProblemDetails | undefined

isHttpStatusCode(404) // true (narrows to HttpStatusCode)
getStatusPhrase(404) // "Not Found"
isInformational(101) // true
isSuccess(204) // true
isRedirect(308) // true
isClientErrorStatus(404) // true
isServerErrorStatus(503) // true
```

### Types

- `ProblemDetails<TExtensions>`: an RFC 9457 problem details object.
- `ProblemDetailsWithSomeDefaults<TExtensions>`: the input of every named exception.
- `HttpStatusCode`: union of every status code in `HttpStatus` (`100 | 101 | 200 | ...`).
- `HttpExceptionOptions`: `{ cause?: unknown; headers?: Record<string, string> }`, extended by
  `RetryAfterOptions`, `UnauthorizedOptions`, `ProxyAuthenticationRequiredOptions`,
  `MethodNotAllowedOptions`, `UpgradeRequiredOptions` and `RangeNotSatisfiableOptions`.
- `ExpressErrorHandlerOptions` and `HonoErrorHandlerOptions`: the options of those handlers.
- `HttpExceptionInit`: the input of `createHttpException`.
- `ResponseLike`: the minimal `Response` shape read by `httpExceptionFromResponse`.

## Why?

I love Nest.js' way of throwing HTTP exceptions to respond to requests with errors (this is heavily
inspired by it). Nest isn't always used in the projects I've been in, and Nest overall isn't
commonly used (although the underlying platforms such as Express and Fastify are), so this aims to
bring a similar experience, with the twist of adhering to current HTTP/API standards.

## Development

```bash
bun install
```

```bash
bun run check # format check, lint (oxlint, type-aware), typecheck (TypeScript 7) and tests
```

```bash
bun run build # tsdown
```

```bash
bun run check:package # publint, attw and a Node.js smoke test of the build
```

The named exceptions in `src/exceptions` are generated. To change them, edit the table in
`scripts/generate-exceptions.ts` and run:

```bash
bun run generate
```

## License

[MIT](LICENSE)
