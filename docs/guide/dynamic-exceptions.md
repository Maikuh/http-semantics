# Creating exceptions dynamically

`createHttpException` returns the named exception for a status code, falling back to a plain
`HttpException` for codes without one (e.g. 418). `type` defaults to `'about:blank'`.

```ts
import { createHttpException, NotFoundException } from 'http-semantics'

const error = createHttpException({ status: 404, detail: 'No such user.' })
error instanceof NotFoundException // true
```
