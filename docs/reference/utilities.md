# Utilities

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
