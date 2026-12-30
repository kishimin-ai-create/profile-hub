# API requirements

The API has two separate spaces. The [API specification](../specification/api-specification.md)
lists the endpoints.

| Space  | Path          | Authentication | Purpose                     |
| ------ | ------------- | -------------- | --------------------------- |
| Public | `/api/public` | None           | Reading for the public site |
| Admin  | `/api/admin`  | Administrator  | Management for the console  |

## Public space

- It only reads. Its responses contain no administrator account data.
- Projects are requested for one section, and the section is required. The API groups the contact
  links by section. A page therefore never receives projects or links of the other section by
  filtering them itself.
- Lists are in the order that the administrator chose.

## Admin space

- One central guard covers the whole space, except what establishes or ends a session.
- Every collection can be listed, created, updated, deleted and reordered.

## Both spaces

- Requests are validated against a schema. An error names each invalid field and the reason, in one
  shared shape.
- An unknown address and an unexpected failure answer in the same shape, without internal details.
- The API publishes an OpenAPI document, from which the two sites generate their clients.
