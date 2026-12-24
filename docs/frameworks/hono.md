# Hono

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
