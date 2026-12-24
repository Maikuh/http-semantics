---
layout: home

hero:
  name: http-semantics
  text: Standard HTTP errors for TypeScript APIs
  tagline: Exception classes, status code enums and error handlers based on RFC 9110 and RFC 9457. Zero dependencies.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Available exceptions
      link: /reference/exceptions
    - theme: alt
      text: GitHub
      link: https://github.com/Maikuh/http-semantics

features:
  - title: Problem details
    details: Every exception carries an RFC 9457 problem details object, with typed extension members.
    link: /guide/exceptions
  - title: Framework handlers
    details: Ready-made error handlers for Express, Fastify and Hono, without depending on any of them.
    link: /frameworks/
  - title: Response headers
    details: Typed options for headers such as Retry-After, Allow and WWW-Authenticate.
    link: /guide/response-headers
---
