import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import express from 'express'
import Fastify from 'fastify'
import { Hono } from 'hono'
import { basicAuth } from 'hono/basic-auth'
import { HTTPException } from 'hono/http-exception'
import { Hono as Hono4 } from 'hono4'

import { InternalServerErrorException } from '../exceptions/internal-server-error.exception'
import { NotFoundException } from '../exceptions/not-found.exception'
import { TooManyRequestsException } from '../exceptions/too-many-requests.exception'
import { UpgradeRequiredException } from '../exceptions/upgrade-required.exception'
import { PROBLEM_JSON_CONTENT_TYPE } from '../types/problem-json.constant'
import {
	expressErrorHandler,
	fastifyErrorHandler,
	honoErrorHandler,
} from './http-error-handler.middleware'

const baseInput = {
	type: 'https://example.com/problems/test',
	instance: '/errors/abc-123',
} as const

const silentLogger = { level: 'silent' } as const

type Secret = { secret?: string }

class RedactedException extends NotFoundException<Secret> {
	override toJSON(): NotFoundException<Secret>['problemDetails'] {
		return { ...super.toJSON(), secret: undefined }
	}
}

// ─── Express ─────────────────────────────────────────────────────────────────

describe('expressErrorHandler', () => {
	let server: Server
	let baseUrl: string
	let fallbackReached = false
	let logged: unknown[] = []

	beforeAll(async () => {
		const app = express()
		app.get('/server-error', () => {
			throw new InternalServerErrorException(baseInput)
		})
		app.get('/stale-headers', (_req, res) => {
			res.set('Content-Encoding', 'gzip')
			throw new NotFoundException(baseInput)
		})
		app.get('/redacted', () => {
			throw new RedactedException({ ...baseInput, secret: 'hidden' })
		})
		app.post('/default', express.json())
		app.post('/converted', express.json(), expressErrorHandler({ convertFrameworkErrors: true }))
		app.get('/http', () => {
			throw new NotFoundException(baseInput)
		})
		app.get('/plain', () => {
			throw new Error('oops')
		})
		app.get('/limited', () => {
			throw new TooManyRequestsException(baseInput, { retryAfter: 30 })
		})
		app.get('/streaming', (_req, res) => {
			res.write('partial')
			throw new NotFoundException(baseInput)
		})
		app.use(expressErrorHandler({ logError: (err) => logged.push(err) }))
		app.use(
			(err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
				fallbackReached = true
				if (res.headersSent) next(err)
				else res.status(500).send('fallback')
			},
		)
		await new Promise<void>((resolve) => {
			server = app.listen(0, () => resolve())
		})
		const { port } = server.address() as AddressInfo
		baseUrl = `http://localhost:${port}`
	})

	afterAll(() => {
		server.close()
	})

	test('responds with problem+json for HttpException', async () => {
		const res = await fetch(`${baseUrl}/http`)
		expect(res.status).toBe(404)
		expect(res.headers.get('content-type')).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		expect(await res.json()).toMatchObject({ ...baseInput, status: 404, title: 'Not Found' })
	})

	test('sends exception headers', async () => {
		const res = await fetch(`${baseUrl}/limited`)
		expect(res.status).toBe(429)
		expect(res.headers.get('retry-after')).toBe('30')
	})

	test('delegates other errors to the next handler', async () => {
		fallbackReached = false
		const res = await fetch(`${baseUrl}/plain`)
		expect(res.status).toBe(500)
		expect(await res.text()).toBe('fallback')
		expect(fallbackReached).toBe(true)
	})

	test('logs 5xx exceptions only', async () => {
		logged = []
		await fetch(`${baseUrl}/http`)
		expect(logged).toEqual([])
		await fetch(`${baseUrl}/server-error`)
		expect(logged).toHaveLength(1)
		expect(logged[0]).toBeInstanceOf(InternalServerErrorException)
	})

	test('removes headers describing the original body', async () => {
		const res = await fetch(`${baseUrl}/stale-headers`)
		expect(res.headers.get('content-encoding')).toBeNull()
		expect(await res.json()).toMatchObject({ status: 404 })
	})

	test('respects toJSON overrides', async () => {
		const res = await fetch(`${baseUrl}/redacted`)
		expect(await res.json()).not.toHaveProperty('secret')
	})

	describe('malformed JSON bodies', () => {
		const init = {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: '{not json',
		}

		test('are delegated by default', async () => {
			expect(await (await fetch(`${baseUrl}/default`, init)).text()).toBe('fallback')
		})

		test('are converted with convertFrameworkErrors', async () => {
			const res = await fetch(`${baseUrl}/converted`, init)
			expect(res.status).toBe(400)
			expect(res.headers.get('content-type')).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
			expect(await res.json()).toMatchObject({ type: 'about:blank', status: 400 })
		})
	})

	test('delegates when headers were already sent', async () => {
		fallbackReached = false
		await fetch(`${baseUrl}/streaming`)
			.then((res) => res.text())
			.catch(() => {})
		expect(fallbackReached).toBe(true)
	})
})

// ─── Fastify ─────────────────────────────────────────────────────────────────

describe('fastifyErrorHandler', () => {
	const app = Fastify({ logger: silentLogger })
	app.setErrorHandler(fastifyErrorHandler())
	app.get('/http', () => {
		throw new NotFoundException(baseInput)
	})
	app.get('/plain', () => {
		throw new Error('secret internals')
	})
	app.get('/limited', () => {
		throw new TooManyRequestsException(baseInput, { retryAfter: 30 })
	})
	app.post('/validated', { schema: { body: { type: 'object', required: ['name'] } } }, () => 'ok')

	app.get('/status', () => {
		throw Object.assign(new Error('Missing.'), { status: 404 })
	})
	app.get('/error-headers', () => {
		throw Object.assign(new Error('Slow down.'), {
			statusCode: 429,
			headers: { 'Retry-After': 7, 'Content-Length': '9999' },
		})
	})
	app.get('/reply-code', (_req, reply) => {
		reply.code(403)
		throw new Error('secret internals')
	})
	app.get('/not-exposed', () => {
		throw Object.assign(new Error('secret internals'), { statusCode: 403, expose: false })
	})
	app.get('/not-an-error', () => {
		throw { statusCode: 409 }
	})
	app.get('/upgrade', () => {
		throw new UpgradeRequiredException(baseInput, { upgrade: ['HTTP/3.0'] })
	})

	afterAll(() => app.close())

	test('uses the status property of errors', async () => {
		const res = await app.inject('/status')
		expect(res.statusCode).toBe(404)
		expect(res.json()).toMatchObject({ detail: 'Missing.' })
	})

	test('sends the headers of framework errors, except those of the body', async () => {
		const res = await app.inject('/error-headers')
		expect(res.statusCode).toBe(429)
		expect(res.headers['retry-after']).toBe('7')
		expect(res.json()).toMatchObject({ detail: 'Slow down.' })
	})

	test.each(['/reply-code', '/not-exposed'])('keeps 403 and hides the message: %s', async (url) => {
		const res = await app.inject(url)
		expect(res.statusCode).toBe(403)
		expect(res.body).not.toContain('secret internals')
	})

	test('converts thrown objects that are not errors', async () => {
		const res = await app.inject('/not-an-error')
		expect(res.json()).toMatchObject({ status: 409, title: 'Conflict' })
	})

	test('sends Upgrade and Connection over HTTP/1.1', async () => {
		const res = await app.inject('/upgrade')
		expect(res.headers).toMatchObject({ upgrade: 'HTTP/3.0', connection: 'Upgrade' })
	})

	test('sends a custom fallback detail', async () => {
		const custom = Fastify({ logger: silentLogger })
		custom.setErrorHandler(fastifyErrorHandler('Try later.'))
		custom.get('/', () => {
			throw new Error('secret internals')
		})
		expect((await custom.inject('/')).json()).toMatchObject({ status: 500, detail: 'Try later.' })
		await custom.close()
	})

	test('responds with problem+json for HttpException', async () => {
		const res = await app.inject({ method: 'GET', url: '/http' })
		expect(res.statusCode).toBe(404)
		expect(res.headers['content-type']).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		expect(res.json()).toMatchObject({ ...baseInput, status: 404, title: 'Not Found' })
	})

	test('sends exception headers', async () => {
		const res = await app.inject({ method: 'GET', url: '/limited' })
		expect(res.statusCode).toBe(429)
		expect(res.headers['retry-after']).toBe('30')
	})

	test('keeps the status code of Fastify validation errors', async () => {
		const res = await app.inject({ method: 'POST', url: '/validated', payload: {} })
		expect(res.statusCode).toBe(400)
		expect(res.headers['content-type']).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		expect(res.json()).toMatchObject({ type: 'about:blank', status: 400, title: 'Bad Request' })
	})

	test('falls back to 500 without leaking the error message', async () => {
		const res = await app.inject({ method: 'GET', url: '/plain' })
		expect(res.statusCode).toBe(500)
		expect(res.headers['content-type']).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		expect(res.json()).toMatchObject({ type: 'about:blank', status: 500 })
		expect(JSON.stringify(res.json())).not.toContain('secret internals')
	})
})

// ─── Hono ────────────────────────────────────────────────────────────────────

describe('honoErrorHandler', () => {
	let logged: unknown[] = []
	const app = new Hono()
	app.onError(honoErrorHandler({ logError: (err) => logged.push(err) }))
	app.use(async (c, next) => {
		c.header('X-Request-Id', 'abc')
		await next()
	})
	app.get('/hono', () => {
		throw new HTTPException(403, { message: 'Nope' })
	})
	app.get('/http', () => {
		throw new NotFoundException(baseInput)
	})
	app.get('/plain', () => {
		throw new Error('secret internals')
	})
	app.get('/limited', () => {
		throw new TooManyRequestsException(baseInput, { retryAfter: 30 })
	})
	app.use('/auth', basicAuth({ username: 'user', password: 'pass' }))
	app.get('/auth', (c) => c.text('ok'))

	test('responds with problem+json for HttpException', async () => {
		const res = await app.request('/http')
		expect(res.status).toBe(404)
		expect(res.headers.get('content-type')).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		expect(await res.json()).toMatchObject({ ...baseInput, status: 404, title: 'Not Found' })
	})

	test('sends exception headers', async () => {
		const res = await app.request('/limited')
		expect(res.status).toBe(429)
		expect(res.headers.get('retry-after')).toBe('30')
	})

	test("renders Hono's own HTTPException response", async () => {
		const res = await app.request('/auth')
		expect(res.status).toBe(401)
		expect(res.headers.get('www-authenticate')).toStartWith('Basic')
	})

	test('falls back to 500 for other errors', async () => {
		const res = await app.request('/plain')
		expect(res.status).toBe(500)
		expect(res.headers.get('content-type')).toStartWith(PROBLEM_JSON_CONTENT_TYPE)
		const body = await res.text()
		expect(JSON.parse(body)).toMatchObject({ type: 'about:blank', status: 500 })
		expect(body).not.toContain('secret internals')
	})

	test('logs 5xx errors only', async () => {
		logged = []
		await app.request('/http')
		expect(logged).toEqual([])
		await app.request('/plain')
		expect(logged).toEqual([new Error('secret internals')])
	})

	test.each(['/http', '/hono', '/plain'])('keeps headers set earlier: %s', async (url) => {
		expect((await app.request(url)).headers.get('x-request-id')).toBe('abc')
	})

	test('logs to the console by default', async () => {
		const consoleError = spyOn(console, 'error').mockImplementation(() => {})
		const custom = new Hono()
		custom.onError(honoErrorHandler('Try later.'))
		custom.get('/', () => {
			throw new Error('secret internals')
		})
		const res = await custom.request('/')
		expect(await res.json()).toMatchObject({ detail: 'Try later.' })
		expect(consoleError).toHaveBeenCalledTimes(1)
		consoleError.mockRestore()
	})

	test('works with Hono 4', async () => {
		const hono4 = new Hono4()
		hono4.onError(honoErrorHandler())
		hono4.get('/', () => {
			throw new NotFoundException(baseInput)
		})
		expect((await hono4.request('/')).status).toBe(404)
	})
})
