# Types

- `ProblemDetails<TExtensions>`: an RFC 9457 problem details object.
- `ProblemDetailsWithSomeDefaults<TExtensions>`: the input of every named exception.
- `HttpStatusCode`: union of every status code in `HttpStatus` (`100 | 101 | 200 | ...`).
- `HttpExceptionOptions`: `{ cause?: unknown; headers?: Record<string, string> }`, extended by
  `RetryAfterOptions`, `UnauthorizedOptions`, `ProxyAuthenticationRequiredOptions`,
  `MethodNotAllowedOptions`, `UpgradeRequiredOptions` and `RangeNotSatisfiableOptions`.
- `ExpressErrorHandlerOptions` and `HonoErrorHandlerOptions`: the options of those handlers.
- `HttpExceptionInit`: the input of `createHttpException`.
- `ResponseLike`: the minimal `Response` shape read by `httpExceptionFromResponse`.
