/**
 * Marks `HttpException` instances. It's in the global symbol registry, so exceptions are
 * recognized even when several copies of this package are installed.
 *
 * @internal
 */
export const HTTP_EXCEPTION_BRAND: unique symbol = Symbol.for('http-semantics.HttpException')
