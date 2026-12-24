# Changelog

Versions before 0.5.0 are described in the
[GitHub releases](https://github.com/Maikuh/http-semantics/releases).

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
