# Handling fetch responses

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
