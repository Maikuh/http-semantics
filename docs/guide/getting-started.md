# Getting started

## Installation

::: code-group

```bash [npm]
npm i http-semantics
```

```bash [pnpm]
pnpm add http-semantics
```

```bash [yarn]
yarn add http-semantics
```

```bash [bun]
bun add http-semantics
```

:::

Requires Node.js 22 or later (or any modern runtime: Bun, Deno, browsers, edge workers). The package
is ESM-only; it can still be loaded with `require()` on Node.js 22.12+, which supports
`require(esm)`. See the [changelog](https://github.com/Maikuh/http-semantics/blob/main/CHANGELOG.md) for breaking changes between versions.

## Quick example

Throw an exception in a route, and let the error handler turn it into a problem details response:

```ts
import express from 'express'
import { expressErrorHandler, NotFoundException } from 'http-semantics'

const app = express()

app.get('/users/:id', (req) => {
	throw new NotFoundException({
		type: 'https://example.com/problems/user-not-found',
		detail: `User ${req.params.id} does not exist.`,
	})
})

app.use(expressErrorHandler())
```

The response has status `404`, `Content-Type: application/problem+json` and this body:

```json
{
	"type": "https://example.com/problems/user-not-found",
	"status": 404,
	"title": "Not Found",
	"detail": "User 1 does not exist."
}
```

## Next steps

- [Throwing exceptions](./exceptions.md): problem details, extension members and custom exceptions.
- [Framework error handlers](../frameworks/index.md): Express, Fastify, Hono and others.
- [Available exceptions](../reference/exceptions.md): every named exception and its status code.
