// Smoke test for the built package (`dist`), run with plain Node.js after `bun run build`.
// Imports the package by its own name (package self-reference), so the `exports` map is used
// exactly as consumers see it. Catches packaging bugs unit tests can't, e.g. minified class
// names or a broken `require()` entry point.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import http2 from 'node:http2'
import { createRequire } from 'node:module'

import express from 'express'
import express4 from 'express4'
import Fastify from 'fastify'
import { Hono } from 'hono'
import { Hono as Hono4 } from 'hono4'

const esm = await import('http-semantics')
const cjs = createRequire(import.meta.url)('http-semantics')

for (const [label, mod] of [
	['import', esm],
	['require', cjs],
]) {
	const error = new mod.NotFoundException({ type: 'about:blank', instance: '/x' })
	assert.ok(error instanceof mod.HttpException, `${label}: instanceof HttpException`)
	assert.ok(error instanceof Error, `${label}: instanceof Error`)
	assert.equal(error.name, 'NotFoundException', `${label}: class name is preserved`)
	assert.equal(error.problemDetails.status, 404, `${label}: status`)
	assert.equal(mod.HttpStatus.NOT_FOUND, 404, `${label}: enums`)
	assert.equal(mod.createHttpException({ status: 429 }).name, 'TooManyRequestsException')
}

assert.equal(esm.NotFoundException, cjs.NotFoundException, 'import and require share one module')

const problem = { type: 'about:blank', detail: 'Slow down.' }
function limited() {
	throw new esm.TooManyRequestsException(problem, { retryAfter: 30 })
}

async function assertLimited(label, response) {
	assert.equal(response.status, 429, `${label}: status`)
	assert.match(response.headers.get('content-type'), /^application\/problem\+json/, label)
	const error = await esm.httpExceptionFromResponse(response)
	assert.ok(error instanceof esm.TooManyRequestsException, `${label}: rebuilt exception`)
	assert.equal(error.headers['Retry-After'], '30', `${label}: headers`)
	assert.equal(error.problemDetails.detail, 'Slow down.', `${label}: detail`)
}

for (const [label, createApp] of [
	['Express 4', express4],
	['Express 5', express],
]) {
	const app = createApp()
	app.get('/', limited)
	app.use(esm.expressErrorHandler())
	const server = app.listen(0)
	await once(server, 'listening')
	await assertLimited(label, await fetch(`http://localhost:${server.address().port}`))
	server.close()
}

for (const [label, app] of [
	['Hono 4', new Hono4()],
	['Hono 5', new Hono()],
]) {
	app.get('/', limited)
	app.onError(esm.honoErrorHandler())
	await assertLimited(label, await app.request('/'))
}

const fastify = Fastify()
fastify.get('/', limited)
fastify.setErrorHandler(esm.fastifyErrorHandler())
await assertLimited('Fastify 5', await fetch(await fastify.listen({ port: 0 })))
await fastify.close()

// HTTP/2 forbids the Upgrade and Connection headers that a 426 carries over HTTP/1.1.
const fastifyHttp2 = Fastify({ http2: true })
fastifyHttp2.get('/', () => {
	throw new esm.UpgradeRequiredException(problem, { upgrade: ['HTTP/3.0'] })
})
fastifyHttp2.setErrorHandler(esm.fastifyErrorHandler())
const session = http2.connect(await fastifyHttp2.listen({ port: 0 }))
const [http2Headers] = await once(session.request({ ':path': '/' }), 'response')
assert.equal(http2Headers[':status'], 426, 'Fastify over HTTP/2: status')
assert.equal(http2Headers.upgrade, undefined, 'Fastify over HTTP/2: no Upgrade header')
session.destroy()
await fastifyHttp2.close()

console.log(`Smoke test passed on Node.js ${process.version}`)
