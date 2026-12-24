# Available exceptions

Each exception sets its `status`, and defaults `title` to the reason phrase. The option column lists the
typed option that sets [response headers](../guide/response-headers.md), if any.

<!--@include: ./_exceptions-table.md-->

Codes that RFC 9110 marks as reserved or unused have no exception (402 Payment Required,
418 (Unused)). For any other code (e.g. 423 Locked), use [`createHttpException`](../guide/dynamic-exceptions.md), or throw
`HttpException` directly with a full problem details object.
