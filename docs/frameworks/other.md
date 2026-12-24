# Other frameworks

```ts
import { isHttpException, PROBLEM_JSON_CONTENT_TYPE } from 'http-semantics'

if (isHttpException(error)) {
	const headers = new Headers(error.headers)
	headers.set('Content-Type', PROBLEM_JSON_CONTENT_TYPE)
	return new Response(JSON.stringify(error), { status: error.problemDetails.status, headers })
}
```
