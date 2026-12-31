# Database specification

The database is Cloudflare D1, which is SQLite. Drizzle ORM defines the schema and generates the
migrations. The Drizzle schema has the exact names of tables and columns.

## Common columns

| Column                   | Type                                | Rule                                   |
| ------------------------ | ----------------------------------- | -------------------------------------- |
| `id`                     | `INTEGER PRIMARY KEY AUTOINCREMENT` | Positive, never reused                 |
| `createdAt`, `updatedAt` | `INTEGER`                           | Milliseconds since the Unix epoch, UTC |

## Tables

| Entity       | Columns                                                                                              | Constraints and indexes                                  |
| ------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `User`       | `email`, password hash                                                                               | `email` is UNIQUE                                        |
| `Profile`    | `name`, `title`, `bio`, `avatar`                                                                     |                                                          |
| `Skill`      | `name`, `displayOrder`                                                                               | Index on `displayOrder`                                  |
| `Portfolio`  | `section`, `name`, `summary`, `technologies`, `repositoryUrl`, `demoUrl`, `imageUrl`, `displayOrder` | `CHECK` on `section`; index on `(section, displayOrder)` |
| `Favourite`  | `name`, `description`, `link`, `displayOrder`                                                        | Index on `displayOrder`                                  |
| `SocialLink` | `section`, `kind`, `url`, `displayOrder`                                                             | `CHECK` on `section`; index on `(section, displayOrder)` |

- `section` allows only `engineering` and `hobby`.
- A `CHECK` on `Favourite` lets `link` start only with `http://` or `https://`.
- `technologies` is a JSON array in a text column.
- `repositoryUrl`, `demoUrl` and `imageUrl` may be empty.
- `displayOrder` is never UNIQUE.
- Deletion removes the row.
- `Skill` has no category and no proficiency. `Portfolio` has no slug.

## Technical records

Failed sign-in attempts and revoked sessions are kept in the database too, because nothing in the
memory of a Worker survives between requests. They are part of the authentication
([#8](https://github.com/kishimin-ai-create/profile-hub/issues/8)) and no content entities.

## Writes

Writes that belong together, such as reordering, go into one `batch()`. D1 has no interactive
transactions.
