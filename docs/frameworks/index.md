# Framework error handlers

Each handler responds with the problem details as the body, the exception's `headers`, and
`Content-Type: application/problem+json`. They only rely on the parts of each framework's API they
use, so no framework is a dependency of this package. They're tested with Express 4 and 5, Fastify 5
and Hono 4 and 5.

- [Express](./express.md)
- [Fastify](./fastify.md)
- [Hono](./hono.md)
- [Other frameworks](./other.md)
