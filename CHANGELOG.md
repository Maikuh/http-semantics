# Changelog

Versions before 0.3.0 have no release notes; see the
[commit history](https://github.com/Maikuh/http-semantics/commits/v0.2.0).

## 0.5.0 (2026-12-24)

### Breaking changes

- Node.js 22 or later is required.
- Extension members need an explicit type argument, e.g. `new NotFoundException<{ userId: string }>(…)`.
- `ProblemDetails['status']` accepts any number, not only the codes in `HttpStatus`.
- `expressErrorHandler` and `honoErrorHandler` log errors answered with a 5xx response to
  `console.error`. Pass `logError` to change it.
- `httpExceptionFromResponse` rejects if the body can't be read, and cancels non-JSON bodies.
- `retryAfter` throws a `RangeError` for invalid dates.

### Added

- `convertFrameworkErrors` option for `expressErrorHandler`.
- `isClientErrorStatus` and `isServerErrorStatus`.
- `httpExceptionFromResponse` copies `Content-Range`.

### Fixed

- `fastifyErrorHandler` honors `err.status`, `err.headers`, `expose: false` and the status set on the
  reply.
- `honoErrorHandler` keeps headers set before an `HTTPException` was thrown.
- `expressErrorHandler` removes `Content-Encoding`, `Content-Language` and `Content-Range` set for the
  original body.
- The handlers send the result of `toJSON()`, so overrides are respected.
- Subclasses of named exceptions keep their own `name`.
- `isHttpException` and the handlers recognize exceptions from another installed copy of the package.
- Header names are merged case-insensitively, empty authentication challenges are omitted, and
  `Upgrade` comes with `Connection: Upgrade` (neither is sent over HTTP/2 by Express and Fastify).
- `createHttpException` sets a default `detail` for codes without a named exception.

## 0.4.0 (2026-11-10)

### Breaking changes

- `instance` is optional, as RFC 9457 allows: `ProblemDetails['instance']` is now `string | undefined`.
- `createHttpException` and the framework handlers omit `instance` from the body when there is none,
  instead of sending `"instance": ""`.

### Added

- `completeLength` option for `RangeNotSatisfiableException`, which sets
  `Content-Range: bytes */<length>`.

## 0.3.0 (2026-11-10)

### Breaking changes

- Node.js 20 or later is required, and the build targets ES2023.
- `fastifyErrorHandler` and `honoErrorHandler` answer errors that aren't `HttpException`s with a `500`
  problem details body instead of `{ message }`. Their first argument is now the fallback `detail`
  (previously `message`), and internal error messages are never sent for 5xx responses.
- `fastifyErrorHandler` keeps the 4xx/5xx `statusCode` of framework errors, such as `400` for schema
  validation, instead of answering with a `500`.
- `honoErrorHandler` renders Hono's own `HTTPException`, such as the `401` from `basicAuth`, instead of
  answering with a `500`.
- Default `detail` texts follow the RFC 9110 wording (e.g. 400, 401, 406, 415, 421 and 429).
- Standard problem details members (`type`, `status`, `title`, `detail`, `instance`) come before
  extension members.
- `ProblemDetailsWithSomeDefaults` no longer makes extension members optional, and a `status` passed to
  a named exception is ignored.

### Added

- `error.headers` on every exception, set through `options.headers` and sent by the bundled handlers.
- Typed options for response headers:
  - `UnauthorizedException`: `wwwAuthenticate`
  - `ProxyAuthenticationRequiredException`: `proxyAuthenticate`
  - `MethodNotAllowedException`: `allow`
  - `UpgradeRequiredException`: `upgrade`
  - `TooManyRequestsException`, `ServiceUnavailableException` and `ContentTooLargeException`:
    `retryAfter` (seconds or a `Date`)
- `createHttpException`, which returns the named exception for a status code.
- `httpExceptionFromResponse`, which rebuilds an exception from a `fetch` response.
- Typed extension members, e.g. `new UnprocessableContentException<{ errors: E[] }>(…)`.
- `UriTooLongException` (414).
- `isHttpStatusCode` and `getStatusPhrase`.

### Fixed

- `error.name` is the class name (e.g. `NotFoundException`) instead of a single letter mangled by the
  minifier.
- `require('http-semantics')` works on Node.js versions that support `require(esm)` (20.19+ and
  22.12+), instead of throwing `ERR_PACKAGE_PATH_NOT_EXPORTED`.
- Named exceptions forward `cause` to `Error`.
- `expressErrorHandler` delegates to `next(err)` when headers have already been sent.
- Removed the `typescript` peer dependency, which caused conflicts with TypeScript 7 and warnings for
  JavaScript users.
