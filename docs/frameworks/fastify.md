# Fastify

```ts
import { fastifyErrorHandler } from 'http-semantics'

fastify.setErrorHandler(fastifyErrorHandler())
```

Errors that carry a 4xx/5xx `statusCode` or `status` (such as Fastify's schema validation errors)
keep their status and `headers`, and are converted to problem details. Their message is sent for 4xx
statuses, unless they have `expose: false`. Any other error uses the 4xx/5xx status already set on the
reply, or `500`. Internal error messages are never sent for 5xx responses; pass a string as the first
argument to customize their `detail`. Errors are logged through `request.log`.
