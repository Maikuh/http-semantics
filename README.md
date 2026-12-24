# http-semantics

[![npm version](https://img.shields.io/npm/v/http-semantics?logo=npm)](https://www.npmjs.com/package/http-semantics)
[![npm downloads](https://img.shields.io/npm/dm/http-semantics)](https://www.npmjs.com/package/http-semantics)
[![types](https://img.shields.io/npm/types/http-semantics)](https://www.npmjs.com/package/http-semantics)
[![bundle size](https://deno.bundlejs.com/badge?q=http-semantics&treeshake=[*])](https://bundlejs.com/?q=http-semantics&treeshake=[*])
[![CI](https://github.com/Maikuh/http-semantics/actions/workflows/ci.yml/badge.svg)](https://github.com/Maikuh/http-semantics/actions/workflows/ci.yml)
[![Release](https://github.com/Maikuh/http-semantics/actions/workflows/release-and-publish.yml/badge.svg)](https://github.com/Maikuh/http-semantics/actions/workflows/release-and-publish.yml)
[![license](https://img.shields.io/npm/l/http-semantics)](LICENSE)

Zero-dependency TypeScript library that helps build HTTP APIs by providing exception classes (for 4xx
and 5xx status codes), status code / reason phrase enums, and ready-made error handlers for
Express, Fastify and Hono, based on the following RFCs:

- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) (HTTP Semantics - Standard)
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) (Problem Details for HTTP APIs - Proposed Standard)
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585) (Additional HTTP Status Codes - Proposed Standard)
- [RFC 7725](https://www.rfc-editor.org/rfc/rfc7725) (451 Unavailable For Legal Reasons - Proposed Standard)

## Installation

```bash
npm i http-semantics
```

```bash
pnpm add http-semantics
```

```bash
yarn add http-semantics
```

```bash
bun add http-semantics
```

Requires Node.js 22 or later (or any modern runtime: Bun, Deno, browsers, edge workers). The package
is ESM-only; it can still be loaded with `require()` on Node.js 22.12+, which supports
`require(esm)`. See the [changelog](CHANGELOG.md) for breaking changes between versions.

## Usage

```ts
import { expressErrorHandler, NotFoundException } from 'http-semantics'

app.get('/users/:id', (req) => {
	throw new NotFoundException({
		type: 'https://example.com/problems/user-not-found',
		detail: `User ${req.params.id} does not exist.`,
	})
})

// Responds with a 404 and an `application/problem+json` body
app.use(expressErrorHandler())
```

## Documentation

Read the full documentation at **[maikuh.github.io/http-semantics](https://maikuh.github.io/http-semantics/)**:

- [Getting started](https://maikuh.github.io/http-semantics/guide/getting-started)
- [Throwing exceptions](https://maikuh.github.io/http-semantics/guide/exceptions)
- [Framework error handlers](https://maikuh.github.io/http-semantics/frameworks/) for Express, Fastify, Hono and others
- [Available exceptions](https://maikuh.github.io/http-semantics/reference/exceptions)

## Why?

I love Nest.js' way of throwing HTTP exceptions to respond to requests with errors (this is heavily
inspired by it). Nest isn't always used in the projects I've been in, and Nest overall isn't
commonly used (although the underlying platforms such as Express and Fastify are), so this aims to
bring a similar experience, with the twist of adhering to current HTTP/API standards.

## Development

```bash
bun install
```

```bash
bun run check # format check, lint (oxlint, type-aware), typecheck (TypeScript 7) and tests
```

```bash
bun run build # tsdown
```

```bash
bun run check:package # publint, attw and a Node.js smoke test of the build
```

```bash
bun run docs:dev # documentation site (VitePress), in `docs`
```

The named exceptions in `src/exceptions` and their table in the docs are generated. To change them, edit the table in
`scripts/generate-exceptions.ts` and run:

```bash
bun run generate
```

## License

[MIT](LICENSE)
