# Express

```ts
import { expressErrorHandler } from 'http-semantics'

// Register after your routes. Non-HttpException errors are passed to `next(err)`.
app.use(expressErrorHandler())
```

| Option                   | Default         | Description                                                                                                             |
| ------------------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `logError`               | `console.error` | Called with every error answered with a 5xx response.                                                                   |
| `convertFrameworkErrors` | `false`         | Also convert errors with a 4xx/5xx `statusCode` or `status`, such as malformed JSON bodies, instead of delegating them. |
