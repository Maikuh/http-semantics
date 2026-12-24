# Throwing exceptions

Every named exception extends `HttpException`, which extends the global `Error`; they're meant to be
`throw`n. The constructor takes an RFC 9457 problem details object:

- `type` is **required**, since it identifies the problem type (use `'about:blank'` when the status
  code says it all).
- `instance` (a URI identifying this specific occurrence) is optional.
- `title` defaults to the status reason phrase and `detail` to a generic description.
- `status` is always set by the class.
- Any other member is an RFC 9457 _extension member_, declared through a type argument.

```ts
import { BadRequestException, isHttpException } from 'http-semantics'

type ValidationErrors = { errors: { field: string; message: string }[] }

try {
	throw new BadRequestException<ValidationErrors>({
		type: 'https://problems-registry.smartbear.com/missing-body-property',
		instance: '/0cb0814e-c51f-4295-85e0-fad0bd2330d5',
		title: 'Missing body property',
		detail: 'The request is missing an expected body property.',
		// Extension members provide more context
		errors: [{ field: 'name', message: 'The body property "name" is required' }],
	})
} catch (error) {
	if (isHttpException(error)) {
		console.log(error.problemDetails) // also what JSON.stringify(error) returns
	}
}
```

## Typed extension members

Extension members need a type argument, which also types them on `problemDetails`. Without it,
undeclared members are type errors, so typos such as `detial` are caught:

```ts
import { UnprocessableContentException } from 'http-semantics'

type ValidationErrors = { errors: { field: string; message: string }[] }

const error = new UnprocessableContentException<ValidationErrors>({
	type: 'https://example.com/problems/validation',
	instance: '/users',
	errors: [{ field: 'email', message: 'Invalid email' }],
})

error.problemDetails.errors[0]?.field // string
```

## Custom exceptions

Extend any exception to model your own errors. `name` is taken from your class:

```ts
class UserNotFoundException extends NotFoundException {
	constructor(id: string) {
		super({ type: '/problems/user-not-found', detail: `User ${id} does not exist.` })
	}
}
```

## Error chaining

Every exception accepts an optional second argument with a `cause`, just like `Error`:

```ts
try {
	await db.users.insert(user)
} catch (cause) {
	throw new ConflictException(
		{ type: '/problems/duplicate-user', instance: `/users/${id}` },
		{ cause },
	)
}
```
