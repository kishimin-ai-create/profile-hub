# API specification

The API is built with Hono and runs on Cloudflare Workers. The OpenAPI document that it generates
has the exact schemas.

## Public

| Method | Path                                               | Returns                                               |
| ------ | -------------------------------------------------- | ----------------------------------------------------- |
| `GET`  | `/api/public/profile`                              | Profile, skills, and contact links grouped by section |
| `GET`  | `/api/public/portfolio?section=engineering\|hobby` | Projects of that section                              |
| `GET`  | `/api/public/favourites`                           | Favourites                                            |

`section` is required. A missing or unknown value is a 400.

## Authentication

| Method | Path                      | Purpose                         |
| ------ | ------------------------- | ------------------------------- |
| `POST` | `/api/admin/auth/login`   | Sign in and establish a session |
| `POST` | `/api/admin/auth/refresh` | Refresh the session             |
| `POST` | `/api/admin/auth/logout`  | End the session                 |
| `GET`  | `/api/admin/auth/me`      | The current administrator       |

- The browser stretches the password with PBKDF2-SHA256, at least 600,000 rounds, with a salt
  derived from the email address. It sends only the 256-bit result.
- The API stores a salted hash of that result and compares in constant time.
- The session is a JWT in a cookie. It expires, and it is rejected after signing out. The console
  forwards `/api` to the API, so the cookie belongs to the console.
- A session ends after one hour without a refresh, and after one day in any case.
- Five attempts to sign in are possible from one address within 15 minutes. A successful one starts
  the count again. An IPv6 network of 64 bits counts as one address.
- Failed attempts and revoked sessions are kept in the database, because nothing in memory survives
  between requests.

What the cookie means for attacks from a browser:

| Attack                        | Protection                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A script steals the session   | `HttpOnly`: no script can read the token. An injected script could still act while the console is open, so the console renders no HTML from input                  |
| Another site calls the API    | `SameSite=Strict`: the cookie does not go along. The API also refuses every origin that is not configured                                                          |
| A sibling site sets a session | The prefix `__Host-` binds the cookie to the console over HTTPS. Development over HTTP goes without prefix and `Secure`, because Safari would not store the cookie |

## Admin

All of these need a session, and so does everything under Authentication except signing in.

| Resource                          | Endpoints                                                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Projects                          | `GET`, `POST` `/api/admin/portfolio`; `GET`, `PUT`, `DELETE` `/api/admin/portfolio/:id`; `PATCH` `/api/admin/portfolio/order`                        |
| Profile                           | `GET`, `PUT` `/api/admin/profile`; `null` until it is saved once                                                                                     |
| Skills, contact links, favourites | `GET`, `POST` `/api/admin/skills`; `PUT`, `DELETE` `/api/admin/skills/:id`; `PATCH` `/api/admin/skills/order`; the same for `links` and `favourites` |

The lists of projects and contact links can be filtered by section, and `order` applies to one
section. It takes every entry of the list exactly once: `{ "section": "hobby", "ids": [3, 1, 2] }`.

Every entry of the admin space has `updatedAt`, the time of its last change. Moving an entry in its
list is no change.

## Health

`GET /api/health` needs no authentication. It succeeds only when the API reaches its database.

## Input

| Field                                       | Rule                                                                                         |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `section`                                   | Required, `engineering` or `hobby`                                                           |
| `name`, `summary` of a project              | Required, at most 100 and 1000 characters                                                    |
| `technologies`                              | Required, a list of 1 to 50 entries with at most 50 characters each; also returned as a list |
| `repositoryUrl`, `demoUrl`, `imageUrl`      | Optional, `http` or `https`                                                                  |
| Name, title and introduction of the profile | Required, at most 100, 100 and 5000 characters                                               |
| Avatar of the profile                       | Required, `http` or `https`                                                                  |
| Name of a skill                             | Required, at most 50 characters                                                              |
| Name and description of a favourite         | Required, at most 100 and 1000 characters                                                    |
| Kind of a contact link                      | Required, `github`, `articles`, `email` or `x`                                               |
| Link of a favourite                         | Required, `http` or `https`                                                                  |
| URL of a contact link                       | Required, `http` or `https`; `mailto` for the email link only                                |

Every address has at most 2000 characters.

## Errors

| Status | When                                                                                                           |
| ------ | -------------------------------------------------------------------------------------------------------------- |
| 400    | The input is invalid. The answer names each field and the reason                                               |
| 401    | The admin space is called without a valid session (`unauthenticated`), or signing in failed (`sign_in_failed`) |
| 403    | A page of a site that is not allowed calls the API                                                             |
| 404    | The address or the entry does not exist                                                                        |
| 429    | There were too many failed sign-ins                                                                            |
| 500    | Something unexpected failed. The answer has no details                                                         |

All of them share one shape. `fields` is empty unless input is invalid.

```json
{
  "error": {
    "code": "invalid_input",
    "message": "The input is invalid.",
    "fields": [{ "field": "name", "reason": "Enter a name" }]
  }
}
```
