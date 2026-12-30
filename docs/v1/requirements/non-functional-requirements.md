# Non-functional requirements

## Performance

- The API works within 10 ms of CPU for a request, the limit of the free plan of Cloudflare Workers.
  Expensive work such as stretching a password happens in the browser.
- The public site is static. A visitor downloads no code of the administrator console and no
  authentication code.

## Availability

- Every service runs on a free plan of Cloudflare. When an allowance is used up, requests fail until
  it resets, and nothing is charged.
- The health of the API can be checked from outside.
- When the API does not answer, a page says that the information could not be loaded.

## Security

- The whole admin API requires authentication, in one central place. Only signing in is open.
- Sessions expire. An expired or ended session is rejected.
- Password hashes are salted, and the password itself never reaches the API.
- Logs contain no passwords, password hashes or tokens.
- An unexpected failure reveals nothing internal.
- Responses carry security headers.
- Only the configured origins may call the API from a browser.
- Links accept `http` and `https` only. `mailto` is allowed for the email contact.
- Secrets live outside the repository, which is public.
- HTTP redirects to HTTPS.
- Search engines do not index the administrator console.

## Privacy

- Google Analytics runs only on the published address of the public site. Development and tests are
  never counted.
- Advertising is refused everywhere. No analytics cookie is stored in the EEA, the United Kingdom
  and Switzerland.

## Accessibility and browsers

- Every operation is possible with the keyboard alone, and errors are announced to assistive
  technology.
- Text has a contrast of at least 4.5:1 against its background.
- The supported browsers are Google Chrome, Microsoft Edge, Firefox, Safari, Chrome on Android and
  Safari on iPhone.

## SEO

- The initial HTML of every public page contains its content, so it is readable without JavaScript.
  It is prerendered at build time and does not contradict what the client renders.
- Each page has its own `title`, `description`, canonical URL, Open Graph tags and Twitter Card.
  Those of the Engineering page describe the person and their work, not the site in general.
- The home page and the Engineering page carry `Person` structured data as JSON-LD.
- `sitemap.xml` lists the home page, both section pages and both contact pages. `robots.txt`
  excludes the administrator console.

## Maintainability

- The three applications are separate workspaces of one repository. Code moves to a shared package
  when two of them need it.
- `CLAUDE.md` defines the limits that CI enforces.

## Data integrity on D1

- D1 has no interactive transactions. Writes that belong together go into one `batch()`, which
  succeeds or fails as a whole.
- The schema checks what SQLite does not check by itself, such as the values of `section`.

## Operations

- The public site, the administrator console and the API are one Cloudflare Worker each, on their
  free `workers.dev` addresses.
- GitHub Actions deploys `main` with Wrangler. After every release the agreed acceptance tests of
  [#34](https://github.com/kishimin-ai-create/profile-hub/issues/34) and
  [#19](https://github.com/kishimin-ai-create/profile-hub/issues/19) run on production. A failure is
  announced and nothing is rolled back.
- D1 can return to any minute of the last seven days. An export is never stored in the repository or
  in workflow artifacts.
